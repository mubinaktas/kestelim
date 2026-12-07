import { Injectable } from '@nestjs/common';
import type { AppointmentChannel, AppointmentStatus, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BookingRules, parseBookingRules } from './booking-rules';
import { localDateOf, localDayBounds } from './local-time';
import type { GeneratedSlot } from './slot-generator';

const DAY_MS = 86_400_000;

export const APPOINTMENT_INCLUDE = {
  slot: { select: { startsAt: true, endsAt: true } },
  service: {
    select: {
      id: true,
      name: true,
      requiredDocuments: true,
      bookingRules: true,
      unit: { select: { id: true, name: true, address: true, phone: true, lat: true, lng: true } },
    },
  },
} as const;

export type AppointmentRow = Prisma.AppointmentGetPayload<{ include: typeof APPOINTMENT_INCLUDE }>;

export type BookingFailure =
  | { kind: 'slot_unavailable' }
  | { kind: 'slot_full' }
  | { kind: 'key_reused' }
  | { kind: 'limit'; rule: 'maxActivePerService' | 'maxActiveTotal' | 'maxPerDay' }
  | { kind: 'no_show_block'; until: Date };

export type BookingResult =
  | { kind: 'created'; appointment: AppointmentRow }
  | { kind: 'replayed'; appointment: AppointmentRow }
  | BookingFailure;

export interface BookingInput {
  userId: string;
  slotId: string;
  idempotencyKey: string | null;
  code: string;
  now: Date;
  channel: AppointmentChannel;
  createdById: string | null;
  note: string | null;
  /** Reschedule: this BOOKED appointment of the same user is cancelled in the same transaction. */
  replacesAppointmentId?: string;
}

/**
 * All appointment writes that must be atomic (CLAUDE.md §6.3, docs/KARARLAR.md K-031):
 *  - capacity: one guarded `UPDATE … SET booked_count = booked_count + 1 WHERE booked_count < capacity`
 *    (plus a CHECK constraint) — no read-modify-write, so no overbooking under any concurrency;
 *  - per-user rules + idempotency: a transaction-scoped advisory lock on the user id serializes
 *    that user's bookings, so double taps and parallel retries see each other's results.
 */
@Injectable()
export class AppointmentStore {
  constructor(private readonly prisma: PrismaService) {}

  book(input: BookingInput): Promise<BookingResult> {
    return this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`appt-user:${input.userId}`}, 0))`;

        if (input.idempotencyKey) {
          const existing = await tx.appointment.findUnique({
            where: { userId_idempotencyKey: { userId: input.userId, idempotencyKey: input.idempotencyKey } },
            include: APPOINTMENT_INCLUDE,
          });
          if (existing) return existing.slotId === input.slotId ? { kind: 'replayed', appointment: existing } : { kind: 'key_reused' };
        }

        const slot = await tx.appointmentSlot.findUnique({
          where: { id: input.slotId },
          include: { service: { select: { id: true, unitId: true, active: true, bookingRules: true, unit: { select: { active: true } } } } },
        });
        if (!slot || slot.status !== 'OPEN' || !slot.service.active || !slot.service.unit.active) return { kind: 'slot_unavailable' };
        const rules = parseBookingRules(slot.service.bookingRules);
        const now = input.now.getTime();
        if (slot.startsAt.getTime() < now + rules.minLeadMinutes * 60_000) return { kind: 'slot_unavailable' };
        if (slot.startsAt.getTime() > now + rules.bookAheadDays * DAY_MS) return { kind: 'slot_unavailable' };

        const failure = await this.checkUserRules(tx, input, slot.serviceId, slot.startsAt, rules);
        if (failure) return failure;

        const updated = await tx.$executeRaw`
          UPDATE appointment_slots SET booked_count = booked_count + 1, updated_at = ${input.now}
          WHERE id = ${slot.id}::uuid AND status = 'OPEN' AND booked_count < capacity`;
        if (updated !== 1) return { kind: 'slot_full' };

        if (input.replacesAppointmentId) {
          const old = await this.cancelInTx(tx, input.replacesAppointmentId, 'CANCELLED_BY_USER', 'RESCHEDULED', input.now);
          if (!old) throw new Error('replaced appointment vanished inside the user lock');
        }

        const appointment = await tx.appointment.create({
          data: {
            userId: input.userId,
            slotId: slot.id,
            serviceId: slot.serviceId,
            unitId: slot.service.unitId,
            code: input.code,
            channel: input.channel,
            note: input.note,
            idempotencyKey: input.idempotencyKey,
            createdById: input.createdById,
          },
          include: APPOINTMENT_INCLUDE,
        });
        return { kind: 'created', appointment };
      },
      { maxWait: 30_000, timeout: 20_000 },
    );
  }

  private async checkUserRules(
    tx: Prisma.TransactionClient,
    input: BookingInput,
    serviceId: string,
    startsAt: Date,
    rules: BookingRules,
  ): Promise<BookingFailure | null> {
    const now = input.now;
    const excludeId = input.replacesAppointmentId ? { NOT: { id: input.replacesAppointmentId } } : {};

    const noShows = await tx.appointment.findMany({
      where: { userId: input.userId, status: 'NO_SHOW', slot: { startsAt: { gte: new Date(now.getTime() - rules.noShowWindowDays * DAY_MS) } } },
      select: { slot: { select: { startsAt: true } } },
      orderBy: { slot: { startsAt: 'desc' } },
    });
    if (noShows.length >= rules.noShowLimit) {
      const until = new Date(noShows[0].slot.startsAt.getTime() + rules.noShowBlockDays * DAY_MS);
      if (until > now) return { kind: 'no_show_block', until };
    }

    const upcoming = { userId: input.userId, status: 'BOOKED' as const, slot: { startsAt: { gt: now } }, ...excludeId };
    if ((await tx.appointment.count({ where: { ...upcoming, serviceId } })) >= rules.maxActivePerService) {
      return { kind: 'limit', rule: 'maxActivePerService' };
    }
    if ((await tx.appointment.count({ where: upcoming })) >= rules.maxActiveTotal) return { kind: 'limit', rule: 'maxActiveTotal' };

    const day = localDayBounds(localDateOf(startsAt));
    const sameDay = await tx.appointment.count({
      where: {
        userId: input.userId,
        status: { in: ['BOOKED', 'COMPLETED'] },
        slot: { startsAt: { gte: day.start, lt: day.end } },
        ...excludeId,
      },
    });
    if (sameDay >= rules.maxPerDay) return { kind: 'limit', rule: 'maxPerDay' };
    return null;
  }

  /** Cancels a BOOKED appointment and frees its seat. Returns null if it was not BOOKED. */
  cancel(appointmentId: string, status: Extract<AppointmentStatus, 'CANCELLED_BY_USER' | 'CANCELLED_BY_UNIT'>, reason: string | null, at: Date) {
    return this.prisma.$transaction((tx) => this.cancelInTx(tx, appointmentId, status, reason, at));
  }

  private async cancelInTx(
    tx: Prisma.TransactionClient,
    appointmentId: string,
    status: Extract<AppointmentStatus, 'CANCELLED_BY_USER' | 'CANCELLED_BY_UNIT'>,
    reason: string | null,
    at: Date,
  ): Promise<AppointmentRow | null> {
    const { count } = await tx.appointment.updateMany({
      where: { id: appointmentId, status: 'BOOKED' },
      data: { status, cancelledAt: at, cancelReason: reason },
    });
    if (count !== 1) return null;
    const row = await tx.appointment.findUniqueOrThrow({ where: { id: appointmentId }, include: APPOINTMENT_INCLUDE });
    await tx.$executeRaw`
      UPDATE appointment_slots SET booked_count = GREATEST(booked_count - 1, 0), updated_at = ${at}
      WHERE id = ${row.slotId}::uuid`;
    return row;
  }

  /** Staff outcome at the desk: BOOKED → COMPLETED or NO_SHOW (seat stays used). */
  async markOutcome(appointmentId: string, status: 'COMPLETED' | 'NO_SHOW', at: Date): Promise<boolean> {
    const { count } = await this.prisma.appointment.updateMany({
      where: { id: appointmentId, status: 'BOOKED' },
      data: { status, ...(status === 'COMPLETED' ? { completedAt: at } : {}) },
    });
    return count === 1;
  }

  findById(id: string): Promise<AppointmentRow | null> {
    return this.prisma.appointment.findUnique({ where: { id }, include: APPOINTMENT_INCLUDE });
  }

  listForUser(userId: string, filter: 'upcoming' | 'past', now: Date, limit = 50): Promise<AppointmentRow[]> {
    const where: Prisma.AppointmentWhereInput =
      filter === 'upcoming'
        ? { userId, status: 'BOOKED', slot: { endsAt: { gt: now } } }
        : { userId, OR: [{ status: { not: 'BOOKED' } }, { slot: { endsAt: { lte: now } } }] };
    return this.prisma.appointment.findMany({
      where,
      include: APPOINTMENT_INCLUDE,
      orderBy: { slot: { startsAt: filter === 'upcoming' ? 'asc' : 'desc' } },
      take: limit,
    });
  }

  /** Inserts missing slots (existing ones — maybe already booked — are never touched). */
  async insertSlots(serviceId: string, slots: GeneratedSlot[]): Promise<number> {
    if (!slots.length) return 0;
    const { count } = await this.prisma.appointmentSlot.createMany({
      data: slots.map((s) => ({ serviceId, startsAt: s.startsAt, endsAt: s.endsAt, capacity: s.capacity })),
      skipDuplicates: true,
    });
    return count;
  }
}

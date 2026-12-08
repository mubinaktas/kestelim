import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import type { Principal } from '../../authz/principal';
import { assertUnitAccess } from '../../authz/unit-scope';
import { ApiError } from '../../common/api-error';
import { Clock } from '../../common/clock';
import { normalizeTrMobile } from '../../common/phone';
import { PUSH_TR } from '../../notifications/messages.tr';
import { UserNotifier } from '../../notifications/user-notifier';
import { PrismaService } from '../../prisma/prisma.service';
import { generateAppointmentCode, parseQrPayload } from '../appointment-code';
import { AppointmentStore } from '../appointment.store';
import { AppointmentsService, AppointmentView, bookingError } from '../appointments.service';
import { localDateOf, localDayBounds } from '../local-time';

/** Panel: daily desk work (CLAUDE.md §6.3, §8.1, §9 "telefonla randevu girişi"). */
@Injectable()
export class AdminAppointmentsService {
  private readonly logger = new Logger(AdminAppointmentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly store: AppointmentStore,
    private readonly citizenSide: AppointmentsService,
    private readonly notifier: UserNotifier,
    private readonly clock: Clock,
  ) {}

  /** The unit's appointments of one local day, with the contact data the desk needs. */
  async dayList(p: Principal, unitId: string, date: string, serviceId?: string) {
    assertUnitAccess(p, unitId);
    const { start, end } = localDayBounds(date);
    const rows = await this.prisma.appointment.findMany({
      where: { unitId, ...(serviceId ? { serviceId } : {}), slot: { startsAt: { gte: start, lt: end } } },
      include: {
        slot: { select: { startsAt: true, endsAt: true } },
        service: { select: { id: true, name: true } },
        user: { select: { fullName: true, phoneE164: true } },
      },
      orderBy: [{ slot: { startsAt: 'asc' } }, { createdAt: 'asc' }],
    });
    return rows.map((a) => ({
      id: a.id,
      status: a.status,
      code: a.code,
      channel: a.channel,
      startsAt: a.slot.startsAt.toISOString(),
      endsAt: a.slot.endsAt.toISOString(),
      service: a.service,
      citizen: { fullName: a.user.fullName, phone: a.user.phoneE164 },
      note: a.note,
      completedAt: a.completedAt?.toISOString() ?? null,
    }));
  }

  /** QR scan (or id + spoken code) at the desk → COMPLETED. Only on the appointment's day. */
  async checkIn(p: Principal, input: { qrPayload?: string; appointmentId?: string; code?: string }) {
    const parsed = input.qrPayload ? parseQrPayload(input.qrPayload) : null;
    const id = parsed?.appointmentId ?? input.appointmentId;
    const code = (parsed?.code ?? input.code ?? '').toUpperCase();
    if (!id || !code) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST);

    const a = await this.mustInScope(p, id);
    if (a.code !== code) throw new ApiError('CHECKIN_CODE_MISMATCH', HttpStatus.BAD_REQUEST);
    const now = this.clock.now();
    if (localDateOf(a.slot.startsAt) !== localDateOf(now)) throw new ApiError('CHECKIN_WRONG_DAY', HttpStatus.CONFLICT);
    if (a.status !== 'BOOKED') throw new ApiError('APPOINTMENT_NOT_ACTIVE', HttpStatus.CONFLICT, { status: a.status });
    if (!(await this.store.markOutcome(id, 'COMPLETED', now))) throw new ApiError('APPOINTMENT_NOT_ACTIVE', HttpStatus.CONFLICT);
    return this.citizenSide.view((await this.store.findById(id))!);
  }

  async markNoShow(p: Principal, id: string) {
    const a = await this.mustInScope(p, id);
    if (a.status !== 'BOOKED') throw new ApiError('APPOINTMENT_NOT_ACTIVE', HttpStatus.CONFLICT, { status: a.status });
    if (this.clock.now() < a.slot.startsAt) throw new ApiError('NO_SHOW_TOO_EARLY', HttpStatus.CONFLICT);
    if (!(await this.store.markOutcome(id, 'NO_SHOW', this.clock.now()))) throw new ApiError('APPOINTMENT_NOT_ACTIVE', HttpStatus.CONFLICT);
    return this.citizenSide.view((await this.store.findById(id))!);
  }

  async cancelByUnit(p: Principal, id: string, reason: string) {
    await this.mustInScope(p, id);
    const cancelled = await this.store.cancel(id, 'CANCELLED_BY_UNIT', reason, this.clock.now());
    if (!cancelled) throw new ApiError('APPOINTMENT_NOT_ACTIVE', HttpStatus.CONFLICT);
    await this.notifier.notify(
      [cancelled.userId],
      { ...PUSH_TR.appointmentCancelledByUnit(cancelled.service.name, cancelled.slot.startsAt, reason), data: { type: 'appointment', id } },
      null,
    );
    return this.citizenSide.view(cancelled);
  }

  /**
   * Holiday / leave / meeting: records the closure, closes overlapping slots and cancels their
   * bookings in one transaction, then tells every affected citizen (CLAUDE.md §6.3).
   */
  async createException(
    p: Principal,
    input: { unitId: string; serviceId?: string; startsAt: string; endsAt: string; reason: string },
  ): Promise<{ id: string; closedSlots: number; cancelledAppointments: number }> {
    assertUnitAccess(p, input.unitId);
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    if (!(endsAt > startsAt)) throw new ApiError('INVALID_DATE_RANGE', HttpStatus.BAD_REQUEST);
    if (input.serviceId) {
      const s = await this.prisma.service.findUnique({ where: { id: input.serviceId }, select: { unitId: true } });
      if (!s || s.unitId !== input.unitId) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    }
    const now = this.clock.now();

    const result = await this.prisma.$transaction(async (tx) => {
      const exception = await tx.slotException.create({
        data: { unitId: input.unitId, serviceId: input.serviceId ?? null, startsAt, endsAt, reason: input.reason, createdById: p.userId },
      });
      const slotWhere = {
        service: { unitId: input.unitId, ...(input.serviceId ? { id: input.serviceId } : {}) },
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
      };
      const closed = await tx.appointmentSlot.updateMany({ where: { ...slotWhere, status: 'OPEN' }, data: { status: 'CLOSED' } });
      const affected = await tx.appointment.findMany({
        where: { status: 'BOOKED', slot: slotWhere },
        select: { id: true, userId: true, slotId: true, slot: { select: { startsAt: true } }, service: { select: { name: true } } },
      });
      if (affected.length) {
        await tx.appointment.updateMany({
          where: { id: { in: affected.map((a) => a.id) }, status: 'BOOKED' },
          data: { status: 'CANCELLED_BY_UNIT', cancelledAt: now, cancelReason: input.reason },
        });
        await tx.$executeRaw`
          UPDATE appointment_slots s SET booked_count = (
            SELECT count(*) FROM appointments a WHERE a.slot_id = s.id AND a.status IN ('BOOKED', 'COMPLETED', 'NO_SHOW')
          ), updated_at = ${now}
          WHERE s.id = ANY(${[...new Set(affected.map((a) => a.slotId))]}::uuid[])`;
      }
      return { id: exception.id, closedSlots: closed.count, affected };
    });

    for (const a of result.affected) {
      await this.notifier.notify(
        [a.userId],
        { ...PUSH_TR.appointmentCancelledByUnit(a.service.name, a.slot.startsAt, input.reason), data: { type: 'appointment', id: a.id } },
        null,
      );
    }
    this.logger.log(`Slot exception ${result.id}: closed=${result.closedSlots} cancelled=${result.affected.length}`);
    return { id: result.id, closedSlots: result.closedSlots, cancelledAppointments: result.affected.length };
  }

  /**
   * For citizens who call or walk in (CLAUDE.md §9). The citizen is found by phone or a
   * minimal account is created (no OTP, no KVKK consent yet — they accept it if they ever log
   * in; the unit informs them verbally, K-032). Same booking rules and atomicity as the app.
   */
  async bookByPhone(
    p: Principal,
    input: { phone: string; fullName?: string; slotId: string; note?: string; idempotencyKey: string | undefined },
  ): Promise<AppointmentView> {
    if (!input.idempotencyKey || !/^[A-Za-z0-9_-]{8,64}$/.test(input.idempotencyKey)) {
      throw new ApiError('IDEMPOTENCY_KEY_REQUIRED', HttpStatus.BAD_REQUEST);
    }
    const phone = normalizeTrMobile(input.phone);
    if (!phone) throw new ApiError('PHONE_INVALID', HttpStatus.BAD_REQUEST);
    const slot = await this.prisma.appointmentSlot.findUnique({ where: { id: input.slotId }, select: { service: { select: { unitId: true } } } });
    assertUnitAccess(p, slot?.service.unitId);

    const user = await this.prisma.user.upsert({
      where: { phoneE164: phone },
      create: { phoneE164: phone, fullName: input.fullName?.trim() || null },
      update: {},
      select: { id: true, status: true, fullName: true },
    });
    if (user.status !== 'ACTIVE') throw new ApiError('ACCOUNT_DISABLED', HttpStatus.FORBIDDEN);
    if (!user.fullName && input.fullName) await this.prisma.user.update({ where: { id: user.id }, data: { fullName: input.fullName.trim() } });

    const result = await this.store.book({
      userId: user.id,
      slotId: input.slotId,
      idempotencyKey: `staff-${input.idempotencyKey}`,
      code: generateAppointmentCode(),
      now: this.clock.now(),
      channel: 'PHONE',
      createdById: p.userId,
      note: input.note?.trim() || null,
    });
    if (result.kind !== 'created' && result.kind !== 'replayed') throw bookingError(result);
    if (result.kind === 'created') {
      await this.notifier.notify(
        [user.id],
        {
          ...PUSH_TR.appointmentBookedByStaff(result.appointment.service.name, result.appointment.slot.startsAt),
          data: { type: 'appointment', id: result.appointment.id },
        },
        null,
      );
    }
    return this.citizenSide.view(result.appointment);
  }

  private async mustInScope(p: Principal, id: string) {
    const a = await this.store.findById(id);
    assertUnitAccess(p, a?.unitId);
    return a!;
  }
}

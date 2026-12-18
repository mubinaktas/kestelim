import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { generateAppointmentCode } from '../appointments/appointment-code';
import type { Principal } from '../authz/principal';
import { assertOwner, assertUnitAccess } from '../authz/unit-scope';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import type { LibraryEvent, LibraryEventRegistration, Prisma } from '../generated/prisma/client';
import { PUSH_TR } from '../notifications/messages.tr';
import { UserNotifier } from '../notifications/user-notifier';
import { PrismaService } from '../prisma/prisma.service';
import { libraryEventQrPayload, parseLibraryEventQr } from './library-rules';
import type { LibraryEventDto, UpdateLibraryEventDto } from './library.dto';

/** Seats counted against capacity. */
const HOLDING = ['REGISTERED', 'ATTENDED'] as const;
const ACTIVE = ['REGISTERED', 'WAITLISTED'] as const;
/** Door check-in opens this long before the start and closes at the end. */
export const EVENT_CHECKIN_EARLY_MS = 30 * 60_000;

type Tx = Prisma.TransactionClient;
type RegistrationWithEvent = LibraryEventRegistration & { event: LibraryEvent };

interface Promotion {
  userIds: string[];
  event: LibraryEvent;
}

/**
 * Library events with a quota and a waiting list (CLAUDE.md §6.3.1, docs/KARARLAR.md K-037).
 * Every change to an event's seats runs with the event row locked (SELECT … FOR UPDATE), so
 * capacity can never be exceeded however many people register at once. Freed seats go to the
 * waiting list in registration order (first that fits), and the promoted people get a push.
 */
@Injectable()
export class LibraryEventsService {
  private readonly logger = new Logger(LibraryEventsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly notifier: UserNotifier,
  ) {}

  // ───────────── public ─────────────

  async upcoming(unitId: string) {
    const now = this.clock.now();
    const events = await this.prisma.libraryEvent.findMany({
      where: { unitId, status: 'ACTIVE', endsAt: { gt: now } },
      orderBy: { startsAt: 'asc' },
      take: 100,
    });
    const counts = await this.counts(events.map((e) => e.id));
    return events.map((e) => this.eventView(e, counts.get(e.id), now));
  }

  async event(id: string) {
    const e = await this.prisma.libraryEvent.findUnique({ where: { id } });
    if (!e || e.status !== 'ACTIVE') throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    const counts = await this.counts([id]);
    return this.eventView(e, counts.get(id), this.clock.now());
  }

  // ───────────── citizen ─────────────

  async register(p: Principal, eventId: string, seatsWanted: number | undefined, key: string | undefined) {
    if (!key || !/^[A-Za-z0-9_-]{8,64}$/.test(key)) throw new ApiError('IDEMPOTENCY_KEY_REQUIRED', HttpStatus.BAD_REQUEST);
    const seats = seatsWanted ?? 1;
    const now = this.clock.now();
    const id = await this.prisma.$transaction(
      async (tx) => {
        const e = await this.lockEvent(tx, eventId);
        if (!e) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
        const replay = await tx.libraryEventRegistration.findUnique({
          where: { userId_idempotencyKey: { userId: p.userId, idempotencyKey: key } },
          select: { id: true, eventId: true },
        });
        if (replay) {
          if (replay.eventId !== eventId) throw new ApiError('IDEMPOTENCY_KEY_REUSED', HttpStatus.UNPROCESSABLE_ENTITY);
          return replay.id;
        }
        if (e.status !== 'ACTIVE' || now >= e.startsAt || (e.registrationOpensAt && now < e.registrationOpensAt)) {
          throw new ApiError('LIBRARY_EVENT_CLOSED', HttpStatus.CONFLICT);
        }
        if (seats > e.maxSeatsPerRegistration) throw new ApiError('LIBRARY_EVENT_SEATS_INVALID', HttpStatus.UNPROCESSABLE_ENTITY);
        const mine = await tx.libraryEventRegistration.count({ where: { eventId, userId: p.userId, status: { in: [...ACTIVE] } } });
        if (mine) throw new ApiError('LIBRARY_EVENT_ALREADY_REGISTERED', HttpStatus.CONFLICT);

        const { taken, waiting } = await this.load(tx, eventId);
        let status: 'REGISTERED' | 'WAITLISTED';
        if (taken + seats <= e.capacity) status = 'REGISTERED';
        else if (waiting < e.waitlistCapacity) status = 'WAITLISTED';
        else throw new ApiError('LIBRARY_EVENT_FULL', HttpStatus.CONFLICT);

        const row = await tx.libraryEventRegistration.create({
          data: { eventId, userId: p.userId, status, seats, code: generateAppointmentCode(), idempotencyKey: key },
        });
        return row.id;
      },
      { maxWait: 30_000, timeout: 20_000 },
    );
    return this.registrationView(await this.mustFind(id));
  }

  async mine(p: Principal) {
    const now = this.clock.now();
    const rows = await this.prisma.libraryEventRegistration.findMany({
      where: { userId: p.userId, event: { endsAt: { gt: new Date(now.getTime() - 7 * 86_400_000) } } },
      include: { event: true },
      orderBy: { event: { startsAt: 'asc' } },
      take: 50,
    });
    return Promise.all(rows.map((r) => this.registrationView(r)));
  }

  async get(p: Principal, id: string) {
    const r = await this.prisma.libraryEventRegistration.findUnique({ where: { id }, include: { event: true } });
    assertOwner(p, r?.userId);
    return this.registrationView(r!);
  }

  /** Allowed until the event starts; a freed seat goes to the waiting list straight away. */
  async cancel(p: Principal, id: string) {
    const r = await this.prisma.libraryEventRegistration.findUnique({ where: { id } });
    assertOwner(p, r?.userId);
    const now = this.clock.now();
    const promotion = await this.prisma.$transaction(async (tx) => {
      const e = await this.lockEvent(tx, r!.eventId);
      if (!e || now >= e.startsAt) throw new ApiError('LIBRARY_EVENT_CLOSED', HttpStatus.CONFLICT);
      const { count } = await tx.libraryEventRegistration.updateMany({
        where: { id, status: { in: [...ACTIVE] } },
        data: { status: 'CANCELLED', cancelledAt: now },
      });
      if (count !== 1) throw new ApiError('APPOINTMENT_NOT_ACTIVE', HttpStatus.CONFLICT);
      return this.promote(tx, e, now);
    });
    await this.notifyPromoted(promotion);
    return this.registrationView(await this.mustFind(id));
  }

  // ───────────── staff ─────────────

  async listForStaff(p: Principal, unitId: string) {
    assertUnitAccess(p, unitId);
    const now = this.clock.now();
    const events = await this.prisma.libraryEvent.findMany({
      where: { unitId, endsAt: { gt: new Date(now.getTime() - 30 * 86_400_000) } },
      orderBy: { startsAt: 'asc' },
      take: 200,
    });
    const counts = await this.counts(events.map((e) => e.id));
    return events.map((e) => ({ ...this.eventView(e, counts.get(e.id), now), status: e.status, cancelReason: e.cancelReason }));
  }

  /**
   * One event for the staff detail page (K-117): any age (the list stops at 30 days), with cancel reason and the
   * registrations counted per status (seats and people). Another library's event is 404.
   */
  async getForStaff(p: Principal, id: string) {
    const e = await this.prisma.libraryEvent.findUnique({ where: { id } });
    assertUnitAccess(p, e?.unitId);
    const now = this.clock.now();
    const [counts, groups] = await Promise.all([
      this.counts([id]),
      this.prisma.libraryEventRegistration.groupBy({ by: ['status'], where: { eventId: id }, _count: { _all: true }, _sum: { seats: true } }),
    ]);
    return {
      ...this.eventView(e!, counts.get(id), now),
      status: e!.status,
      cancelReason: e!.cancelReason,
      createdAt: e!.createdAt.toISOString(),
      updatedAt: e!.updatedAt.toISOString(),
      registrationsByStatus: Object.fromEntries(groups.map((g) => [g.status, { registrations: g._count._all, seats: g._sum.seats ?? 0 }])),
    };
  }

  async create(p: Principal, unitId: string, dto: LibraryEventDto) {
    assertUnitAccess(p, unitId);
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    const now = this.clock.now();
    if (endsAt <= startsAt || startsAt <= now || endsAt.getTime() - startsAt.getTime() > 12 * 3_600_000) {
      throw new ApiError('DATE_RANGE_INVALID', HttpStatus.UNPROCESSABLE_ENTITY);
    }
    const opensAt = dto.registrationOpensAt ? new Date(dto.registrationOpensAt) : null;
    if (opensAt && opensAt >= startsAt) throw new ApiError('DATE_RANGE_INVALID', HttpStatus.UNPROCESSABLE_ENTITY);
    const e = await this.prisma.libraryEvent.create({
      data: {
        unitId,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        place: dto.place?.trim() || null,
        audienceNote: dto.audienceNote?.trim() || null,
        startsAt,
        endsAt,
        capacity: dto.capacity,
        waitlistCapacity: dto.waitlistCapacity ?? 10,
        maxSeatsPerRegistration: dto.maxSeatsPerRegistration ?? 1,
        registrationOpensAt: opensAt,
        createdById: p.userId,
      },
    });
    return this.eventView(e, undefined, now);
  }

  /** Raising the capacity promotes waiting people; it can never drop below the seats already given. */
  async update(p: Principal, id: string, dto: UpdateLibraryEventDto) {
    const existing = await this.prisma.libraryEvent.findUnique({ where: { id }, select: { unitId: true } });
    assertUnitAccess(p, existing?.unitId);
    const now = this.clock.now();
    const promotion = await this.prisma.$transaction(async (tx) => {
      const e = (await this.lockEvent(tx, id))!;
      if (e.status !== 'ACTIVE' || e.endsAt <= now) throw new ApiError('LIBRARY_EVENT_CLOSED', HttpStatus.CONFLICT);
      if (dto.capacity !== undefined) {
        const { taken } = await this.load(tx, id);
        if (dto.capacity < taken) throw new ApiError('LIBRARY_EVENT_CAPACITY_TOO_LOW', HttpStatus.CONFLICT);
      }
      const updated = await tx.libraryEvent.update({
        where: { id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          ...(dto.description !== undefined ? { description: dto.description.trim() || null } : {}),
          ...(dto.place !== undefined ? { place: dto.place.trim() || null } : {}),
          ...(dto.audienceNote !== undefined ? { audienceNote: dto.audienceNote.trim() || null } : {}),
          ...(dto.capacity !== undefined ? { capacity: dto.capacity } : {}),
          ...(dto.waitlistCapacity !== undefined ? { waitlistCapacity: dto.waitlistCapacity } : {}),
        },
      });
      return this.promote(tx, updated, now);
    });
    await this.notifyPromoted(promotion);
    const e = await this.prisma.libraryEvent.findUniqueOrThrow({ where: { id } });
    return this.eventView(e, (await this.counts([id])).get(id), now);
  }

  async cancelEvent(p: Principal, id: string, reason: string) {
    const existing = await this.prisma.libraryEvent.findUnique({ where: { id }, select: { unitId: true } });
    assertUnitAccess(p, existing?.unitId);
    const now = this.clock.now();
    const { event, userIds } = await this.prisma.$transaction(async (tx) => {
      const e = (await this.lockEvent(tx, id))!;
      if (e.status !== 'ACTIVE' || e.endsAt <= now) throw new ApiError('LIBRARY_EVENT_CLOSED', HttpStatus.CONFLICT);
      const affected = await tx.libraryEventRegistration.findMany({
        where: { eventId: id, status: { in: [...ACTIVE] } },
        select: { userId: true },
      });
      await tx.libraryEventRegistration.updateMany({
        where: { eventId: id, status: { in: [...ACTIVE] } },
        data: { status: 'EVENT_CANCELLED', cancelledAt: now },
      });
      const event = await tx.libraryEvent.update({ where: { id }, data: { status: 'CANCELLED', cancelReason: reason.trim() } });
      return { event, userIds: affected.map((a) => a.userId) };
    });
    await this.notifier.notify(
      userIds,
      { ...PUSH_TR.libraryEventCancelled(event.title, event.startsAt, reason.trim()), data: { type: 'library-event', id } },
      null,
    );
    return { ...this.eventView(event, undefined, now), status: event.status, notified: userIds.length };
  }

  /** Attendee list for the door (names only — no phone numbers, CLAUDE.md §10.1 minimisation). */
  async registrations(p: Principal, eventId: string) {
    const e = await this.prisma.libraryEvent.findUnique({ where: { id: eventId }, select: { unitId: true } });
    assertUnitAccess(p, e?.unitId);
    const rows = await this.prisma.libraryEventRegistration.findMany({
      where: { eventId },
      include: { user: { select: { fullName: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((r) => ({
      id: r.id,
      status: r.status,
      seats: r.seats,
      code: r.code,
      citizen: { fullName: r.user.fullName },
      createdAt: r.createdAt.toISOString(),
      promotedAt: r.promotedAt?.toISOString() ?? null,
      checkedInAt: r.checkedInAt?.toISOString() ?? null,
    }));
  }

  async checkIn(p: Principal, qr: string) {
    const parsed = parseLibraryEventQr(qr);
    if (!parsed) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST);
    const r = await this.prisma.libraryEventRegistration.findUnique({ where: { id: parsed.registrationId }, include: { event: true } });
    assertUnitAccess(p, r?.event.unitId);
    if (r!.code !== parsed.code) throw new ApiError('CHECKIN_CODE_MISMATCH', HttpStatus.BAD_REQUEST);
    const now = this.clock.now();
    if (now.getTime() < r!.event.startsAt.getTime() - EVENT_CHECKIN_EARLY_MS || now >= r!.event.endsAt) {
      throw new ApiError('LIBRARY_EVENT_CHECKIN_WINDOW', HttpStatus.CONFLICT);
    }
    const { count } = await this.prisma.libraryEventRegistration.updateMany({
      where: { id: r!.id, status: 'REGISTERED' },
      data: { status: 'ATTENDED', checkedInAt: now, checkinStaffId: p.userId },
    });
    if (count !== 1) throw new ApiError('APPOINTMENT_NOT_ACTIVE', HttpStatus.CONFLICT);
    return this.registrationView(await this.mustFind(r!.id));
  }

  // ───────────── job ─────────────

  /**
   * Every minute: seats freed outside this service (e.g. account deletion) go to the waiting list;
   * people still waiting when the event starts expire; registered people who never showed up are
   * marked NO_SHOW once it ends. Event no-shows do not count toward desk penalties (K-037).
   */
  async housekeeping(): Promise<{ promoted: number; expired: number; noShow: number }> {
    const now = this.clock.now();
    const candidates = await this.prisma.libraryEvent.findMany({
      where: { status: 'ACTIVE', startsAt: { gt: now }, registrations: { some: { status: 'WAITLISTED' } } },
      select: { id: true },
      take: 200,
    });
    let promoted = 0;
    for (const { id } of candidates) {
      const promotion = await this.prisma.$transaction(async (tx) => {
        const e = await this.lockEvent(tx, id);
        return e ? this.promote(tx, e, now) : null;
      });
      if (promotion) {
        promoted += promotion.userIds.length;
        await this.notifyPromoted(promotion);
      }
    }
    const expired = await this.prisma.$executeRaw`
      UPDATE library_event_registrations r SET status = 'EXPIRED', updated_at = ${now}
      FROM library_events e
      WHERE r.event_id = e.id AND r.status = 'WAITLISTED' AND e.starts_at <= ${now}`;
    const noShow = await this.prisma.$executeRaw`
      UPDATE library_event_registrations r SET status = 'NO_SHOW', updated_at = ${now}
      FROM library_events e
      WHERE r.event_id = e.id AND r.status = 'REGISTERED' AND e.ends_at <= ${now}`;
    return { promoted, expired, noShow };
  }

  // ───────────── internals ─────────────

  private async lockEvent(tx: Tx, id: string): Promise<LibraryEvent | null> {
    const rows = await tx.$queryRaw<{ id: string }[]>`SELECT id::text AS id FROM library_events WHERE id = ${id}::uuid FOR UPDATE`;
    if (!rows.length) return null;
    return tx.libraryEvent.findUnique({ where: { id } });
  }

  private async load(tx: Tx, eventId: string): Promise<{ taken: number; waiting: number }> {
    const [held, waiting] = await Promise.all([
      tx.libraryEventRegistration.aggregate({ where: { eventId, status: { in: [...HOLDING] } }, _sum: { seats: true } }),
      tx.libraryEventRegistration.count({ where: { eventId, status: 'WAITLISTED' } }),
    ]);
    return { taken: held._sum.seats ?? 0, waiting };
  }

  /** Event row must be locked by the caller. First-fit in registration order. */
  private async promote(tx: Tx, e: LibraryEvent, now: Date): Promise<Promotion> {
    if (e.status !== 'ACTIVE' || now >= e.startsAt) return { userIds: [], event: e };
    let free = e.capacity - (await this.load(tx, e.id)).taken;
    if (free <= 0) return { userIds: [], event: e };
    const waiting = await tx.libraryEventRegistration.findMany({
      where: { eventId: e.id, status: 'WAITLISTED' },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { id: true, userId: true, seats: true },
    });
    const userIds: string[] = [];
    for (const w of waiting) {
      if (free <= 0) break;
      if (w.seats > free) continue;
      await tx.libraryEventRegistration.update({ where: { id: w.id }, data: { status: 'REGISTERED', promotedAt: now } });
      free -= w.seats;
      userIds.push(w.userId);
    }
    return { userIds, event: e };
  }

  private async notifyPromoted({ userIds, event }: Promotion): Promise<void> {
    if (!userIds.length) return;
    this.logger.log(`Library event ${event.id}: ${userIds.length} promoted from the waiting list`);
    // About the person's own registration → sent regardless of informational settings (K-029).
    await this.notifier.notify(
      userIds,
      { ...PUSH_TR.libraryEventPromoted(event.title, event.startsAt), data: { type: 'library-event', id: event.id } },
      null,
    );
  }

  private async counts(ids: string[]): Promise<Map<string, { taken: number; waiting: number }>> {
    const out = new Map<string, { taken: number; waiting: number }>();
    if (!ids.length) return out;
    const rows = await this.prisma.libraryEventRegistration.groupBy({
      by: ['eventId', 'status'],
      where: { eventId: { in: ids }, status: { in: ['REGISTERED', 'ATTENDED', 'WAITLISTED'] } },
      _sum: { seats: true },
      _count: { _all: true },
    });
    for (const r of rows) {
      const c = out.get(r.eventId) ?? { taken: 0, waiting: 0 };
      if (r.status === 'WAITLISTED') c.waiting += r._count._all;
      else c.taken += r._sum.seats ?? 0;
      out.set(r.eventId, c);
    }
    return out;
  }

  private async mustFind(id: string): Promise<RegistrationWithEvent> {
    return this.prisma.libraryEventRegistration.findUniqueOrThrow({ where: { id }, include: { event: true } });
  }

  private eventView(e: LibraryEvent, c: { taken: number; waiting: number } | undefined, now: Date) {
    const taken = c?.taken ?? 0;
    const waiting = c?.waiting ?? 0;
    const open = e.status === 'ACTIVE' && now < e.startsAt && (!e.registrationOpensAt || now >= e.registrationOpensAt);
    return {
      id: e.id,
      unitId: e.unitId,
      title: e.title,
      description: e.description,
      place: e.place,
      audienceNote: e.audienceNote,
      startsAt: e.startsAt.toISOString(),
      endsAt: e.endsAt.toISOString(),
      capacity: e.capacity,
      seatsLeft: Math.max(e.capacity - taken, 0),
      waitlistCapacity: e.waitlistCapacity,
      waitlistLength: waiting,
      maxSeatsPerRegistration: e.maxSeatsPerRegistration,
      registrationOpensAt: e.registrationOpensAt?.toISOString() ?? null,
      registrationOpen: open,
    };
  }

  private async registrationView(r: RegistrationWithEvent) {
    const position =
      r.status === 'WAITLISTED'
        ? (await this.prisma.libraryEventRegistration.count({
            where: { eventId: r.eventId, status: 'WAITLISTED', createdAt: { lte: r.createdAt } },
          }))
        : null;
    const hasTicket = r.status === 'REGISTERED' || r.status === 'ATTENDED';
    return {
      id: r.id,
      status: r.status,
      seats: r.seats,
      code: hasTicket ? r.code : null,
      qrPayload: hasTicket ? libraryEventQrPayload(r.id, r.code) : null,
      waitlistPosition: position,
      promotedAt: r.promotedAt?.toISOString() ?? null,
      checkedInAt: r.checkedInAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
      event: {
        id: r.event.id,
        unitId: r.event.unitId,
        title: r.event.title,
        place: r.event.place,
        startsAt: r.event.startsAt.toISOString(),
        endsAt: r.event.endsAt.toISOString(),
        status: r.event.status,
      },
    };
  }
}

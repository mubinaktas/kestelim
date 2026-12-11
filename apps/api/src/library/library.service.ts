import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { generateAppointmentCode } from '../appointments/appointment-code';
import { addDays, isLocalDate, LocalDate, localDateOf, localDayBounds, localInstant } from '../appointments/local-time';
import type { Principal } from '../authz/principal';
import { assertOwner, assertUnitAccess } from '../authz/unit-scope';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  checkWindow,
  DEFAULT_LIBRARY_RULES,
  libraryQrPayload,
  LibraryRulesConfig,
  limitsFor,
  parseExamPeriods,
  parseLibraryQr,
} from './library-rules';

const DAY_MS = 86_400_000;
const ACTIVE = ['BOOKED', 'CHECKED_IN'] as const;

type ReservationRow = Prisma.LibraryReservationGetPayload<{ include: { resource: { select: { id: true; name: true; zone: true; floor: true; type: true } } } }>;

export interface ReserveInput {
  /** Needed when resourceId is omitted. */
  unitId?: string;
  date: LocalDate;
  startMinute: number;
  endMinute: number;
  /** Omit to let the server pick ("bana en uygun masa"). */
  resourceId?: string;
  /** For automatic choice: required features (e.g. POWER) and optional zone. */
  features?: string[];
  zone?: string;
  idempotencyKey: string | undefined;
}

/**
 * Library desk / room reservations (CLAUDE.md §6.3.1, K-033). Overlaps on a resource are
 * impossible by the exclusion constraint; inserts use ON CONFLICT DO NOTHING so a lost race
 * simply moves on to the next free desk. Per-user rules run under a per-user advisory lock.
 */
@Injectable()
export class LibraryService {
  private readonly logger = new Logger(LibraryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  async rules(unitId: string): Promise<LibraryRulesConfig> {
    const r = await this.prisma.libraryRules.findUnique({ where: { unitId } });
    if (!r) return DEFAULT_LIBRARY_RULES;
    const { examPeriods, ...rest } = r;
    return { ...DEFAULT_LIBRARY_RULES, ...pickRuleNumbers(rest), examPeriods: parseExamPeriods(examPeriods) };
  }

  // ───────────── public ─────────────

  /**
   * Rules a citizen should know before booking (K-108): hours, block size, daily limit,
   * how far ahead, the QR check-in window and the no-show rule, plus today's effective limits
   * (exam periods may change them). Nothing here is personal.
   */
  async publicRules(unitId: string) {
    await this.mustLibrary(unitId);
    const rules = await this.rules(unitId);
    const today = localDateOf(this.clock.now());
    const exam = rules.examPeriods.find((p) => p.from <= today && today <= p.to) ?? null;
    return {
      ...rules,
      today: { date: today, ...limitsFor(rules, today), examPeriod: exam },
    };
  }

  async resources(unitId: string) {
    await this.mustLibrary(unitId);
    return this.prisma.libraryResource.findMany({
      where: { unitId, active: true },
      select: { id: true, type: true, name: true, zone: true, floor: true, capacity: true, features: true, layoutX: true, layoutY: true },
      orderBy: [{ zone: 'asc' }, { name: 'asc' }],
    });
  }

  /** Seat map data: which resources are free for the whole window. */
  async availability(unitId: string, date: string, startMinute: number, endMinute: number) {
    await this.mustLibrary(unitId);
    if (!isLocalDate(date)) throw new ApiError('INVALID_DATE_RANGE', HttpStatus.BAD_REQUEST);
    const startsAt = localInstant(date, startMinute);
    const endsAt = localInstant(date, endMinute);
    const [resources, busy] = await Promise.all([
      this.resources(unitId),
      this.prisma.libraryReservation.findMany({
        where: { unitId, status: { in: [...ACTIVE] }, startsAt: { lt: endsAt }, endsAt: { gt: startsAt } },
        select: { resourceId: true },
      }),
    ]);
    const taken = new Set(busy.map((b) => b.resourceId));
    return { date, startMinute, endMinute, resources: resources.map((r) => ({ ...r, free: !taken.has(r.id) })) };
  }

  /** "Şu an kütüphane doluluğu: 38/60 masa" (CLAUDE.md §6.3.1 home card). */
  async occupancy(unitId: string) {
    await this.mustLibrary(unitId);
    const now = this.clock.now();
    const [desks, occupied] = await Promise.all([
      this.prisma.libraryResource.count({ where: { unitId, type: 'DESK', active: true } }),
      this.prisma.libraryReservation.findMany({
        where: { unitId, status: { in: [...ACTIVE] }, startsAt: { lte: now }, endsAt: { gt: now }, resource: { type: 'DESK' } },
        distinct: ['resourceId'],
        select: { resourceId: true },
      }),
    ]);
    return { totalDesks: desks, occupiedDesks: occupied.length, at: now.toISOString() };
  }

  // ───────────── citizen ─────────────

  async reserve(p: Principal, input: ReserveInput) {
    const key = input.idempotencyKey;
    if (!key || !/^[A-Za-z0-9_-]{8,64}$/.test(key)) throw new ApiError('IDEMPOTENCY_KEY_REQUIRED', HttpStatus.BAD_REQUEST);
    if (!isLocalDate(input.date)) throw new ApiError('INVALID_DATE_RANGE', HttpStatus.BAD_REQUEST);
    const unitId = await this.unitOfRequest(input);
    const rules = await this.rules(unitId);
    const now = this.clock.now();

    if (checkWindow(rules, input.date, input.startMinute, input.endMinute)) {
      throw new ApiError('LIBRARY_WINDOW_INVALID', HttpStatus.BAD_REQUEST, { problem: checkWindow(rules, input.date, input.startMinute, input.endMinute) });
    }
    const startsAt = localInstant(input.date, input.startMinute);
    const endsAt = localInstant(input.date, input.endMinute);
    const today = localDateOf(now);
    // The current block may still be taken (e.g. 10:10 for 10:00–11:00), the past may not.
    if (input.date < today || input.date > addDays(today, rules.bookAheadDays) || endsAt.getTime() - now.getTime() < 15 * 60_000) {
      throw new ApiError('LIBRARY_DAY_NOT_OPEN', HttpStatus.CONFLICT);
    }

    const id = await this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`lib-user:${p.userId}`}, 0))`;
        const existing = await tx.libraryReservation.findUnique({
          where: { userId_idempotencyKey: { userId: p.userId, idempotencyKey: key } },
          select: { id: true },
        });
        if (existing) return existing.id;

        await this.checkUserRules(tx, p.userId, unitId, rules, input.date, startsAt, endsAt, now);

        const candidates = input.resourceId
          ? [input.resourceId]
          : (
              await tx.libraryResource.findMany({
                where: {
                  unitId,
                  type: 'DESK',
                  active: true,
                  ...(input.zone ? { zone: input.zone } : {}),
                  ...(input.features?.length ? { features: { hasEvery: input.features } } : {}),
                  reservations: { none: { status: { in: [...ACTIVE] }, startsAt: { lt: endsAt }, endsAt: { gt: startsAt } } },
                },
                select: { id: true },
                orderBy: [{ zone: 'asc' }, { name: 'asc' }],
                take: 20,
              })
            ).map((r) => r.id);

        const code = generateAppointmentCode();
        for (const resourceId of candidates) {
          const newId = randomUUID();
          const inserted = await tx.$executeRaw`
            INSERT INTO library_reservations (id, resource_id, unit_id, user_id, starts_at, ends_at, status, code, idempotency_key, created_at, updated_at)
            SELECT ${newId}::uuid, r.id, r.unit_id, ${p.userId}::uuid, ${startsAt}, ${endsAt}, 'BOOKED', ${code}, ${key}, ${now}, ${now}
            FROM library_resources r WHERE r.id = ${resourceId}::uuid AND r.unit_id = ${unitId}::uuid AND r.active
            ON CONFLICT DO NOTHING`;
          if (inserted === 1) return newId;
        }
        throw new ApiError(input.resourceId ? 'LIBRARY_RESOURCE_TAKEN' : 'LIBRARY_NO_FREE_RESOURCE', HttpStatus.CONFLICT);
      },
      { maxWait: 30_000, timeout: 20_000 },
    );
    return this.view(await this.mustFind(id));
  }

  async mine(p: Principal) {
    const now = this.clock.now();
    const rows = await this.prisma.libraryReservation.findMany({
      where: { userId: p.userId, OR: [{ endsAt: { gt: new Date(now.getTime() - DAY_MS) } }, { status: { in: [...ACTIVE] } }] },
      include: { resource: { select: { id: true, name: true, zone: true, floor: true, type: true } } },
      orderBy: { startsAt: 'asc' },
      take: 50,
    });
    return rows.map((r) => this.view(r));
  }

  async get(p: Principal, id: string) {
    const r = await this.prisma.libraryReservation.findUnique({ where: { id }, include: { resource: { select: { id: true, name: true, zone: true, floor: true, type: true } } } });
    assertOwner(p, r?.userId);
    return this.view(r!);
  }

  /** Before the start: cancel. After the start (leaving early): the rest of the block is freed. */
  async cancelOrRelease(p: Principal, id: string) {
    const r = await this.prisma.libraryReservation.findUnique({ where: { id } });
    assertOwner(p, r?.userId);
    const now = this.clock.now();
    const { count } =
      now < r!.startsAt
        ? await this.prisma.libraryReservation.updateMany({ where: { id, status: 'BOOKED' }, data: { status: 'CANCELLED', releasedAt: now } })
        : await this.prisma.libraryReservation.updateMany({
            where: { id, status: { in: [...ACTIVE] }, endsAt: { gt: now } },
            data: { status: 'COMPLETED', endsAt: now, releasedAt: now },
          });
    if (count !== 1) throw new ApiError('APPOINTMENT_NOT_ACTIVE', HttpStatus.CONFLICT);
    return this.view(await this.mustFind(id));
  }

  // ───────────── staff / door tablet ─────────────

  async checkIn(p: Principal, qr: string) {
    const parsed = parseLibraryQr(qr);
    if (!parsed) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST);
    const r = await this.prisma.libraryReservation.findUnique({ where: { id: parsed.reservationId } });
    assertUnitAccess(p, r?.unitId);
    if (r!.code !== parsed.code) throw new ApiError('CHECKIN_CODE_MISMATCH', HttpStatus.BAD_REQUEST);
    const rules = await this.rules(r!.unitId);
    const now = this.clock.now().getTime();
    const opens = r!.startsAt.getTime() - rules.checkinEarlyMinutes * 60_000;
    const closes = r!.startsAt.getTime() + rules.checkinGraceMinutes * 60_000;
    if (now < opens || now > closes) throw new ApiError('LIBRARY_CHECKIN_WINDOW', HttpStatus.CONFLICT);
    const { count } = await this.prisma.libraryReservation.updateMany({
      where: { id: r!.id, status: 'BOOKED' },
      data: { status: 'CHECKED_IN', checkedInAt: new Date(now), checkinMethod: 'QR', checkinStaffId: p.userId },
    });
    if (count !== 1) throw new ApiError('APPOINTMENT_NOT_ACTIVE', HttpStatus.CONFLICT);
    return this.view(await this.mustFind(r!.id));
  }

  async dayList(p: Principal, unitId: string, date: string) {
    assertUnitAccess(p, unitId);
    if (!isLocalDate(date)) throw new ApiError('INVALID_DATE_RANGE', HttpStatus.BAD_REQUEST);
    const { start, end } = localDayBounds(date);
    const rows = await this.prisma.libraryReservation.findMany({
      where: { unitId, startsAt: { gte: start, lt: end } },
      include: { resource: { select: { name: true, zone: true } }, user: { select: { fullName: true } } },
      orderBy: [{ startsAt: 'asc' }],
    });
    return rows.map((r) => ({
      id: r.id,
      status: r.status,
      code: r.code,
      startsAt: r.startsAt.toISOString(),
      endsAt: r.endsAt.toISOString(),
      resource: r.resource,
      citizen: { fullName: r.user.fullName },
      checkedInAt: r.checkedInAt?.toISOString() ?? null,
    }));
  }

  /**
   * Every minute: reservations not checked in within the grace period are released
   * (RELEASED_NO_SHOW, frees the desk), finished check-ins are completed.
   */
  async housekeeping(): Promise<{ released: number; completed: number }> {
    const now = this.clock.now();
    const released = await this.prisma.$executeRaw`
      UPDATE library_reservations lr SET status = 'RELEASED_NO_SHOW', released_at = ${now}, updated_at = ${now}
      FROM units u LEFT JOIN library_rules rules ON rules.unit_id = u.id
      WHERE lr.unit_id = u.id AND lr.status = 'BOOKED'
        AND lr.starts_at + make_interval(mins => COALESCE(rules.checkin_grace_minutes, ${DEFAULT_LIBRARY_RULES.checkinGraceMinutes})) < ${now}`;
    const completed = await this.prisma.$executeRaw`
      UPDATE library_reservations SET status = 'COMPLETED', updated_at = ${now}
      WHERE status = 'CHECKED_IN' AND ends_at <= ${now}`;
    if (released) this.logger.log(`Library: released ${released} unclaimed reservation(s)`);
    return { released, completed };
  }

  // ───────────── internals ─────────────

  private async checkUserRules(
    tx: Prisma.TransactionClient,
    userId: string,
    unitId: string,
    rules: LibraryRulesConfig,
    date: LocalDate,
    startsAt: Date,
    endsAt: Date,
    now: Date,
  ): Promise<void> {
    const noShows = await tx.libraryReservation.findMany({
      where: { userId, status: 'RELEASED_NO_SHOW', startsAt: { gte: new Date(now.getTime() - rules.noShowWindowDays * DAY_MS) } },
      select: { startsAt: true },
      orderBy: { startsAt: 'desc' },
    });
    if (noShows.length >= rules.noShowLimit) {
      const until = new Date(noShows[0].startsAt.getTime() + rules.noShowBlockDays * DAY_MS);
      if (until > now) throw new ApiError('LIBRARY_BLOCKED', HttpStatus.FORBIDDEN, { until: until.toISOString() });
    }
    const overlapping = await tx.libraryReservation.count({
      where: { userId, status: { in: [...ACTIVE] }, startsAt: { lt: endsAt }, endsAt: { gt: startsAt } },
    });
    if (overlapping) throw new ApiError('LIBRARY_OVERLAP', HttpStatus.CONFLICT);

    const day = localDayBounds(date);
    const sameDay = await tx.libraryReservation.findMany({
      where: { userId, unitId, status: { in: ['BOOKED', 'CHECKED_IN', 'COMPLETED'] }, startsAt: { gte: day.start, lt: day.end } },
      select: { startsAt: true, endsAt: true },
    });
    const used = sameDay.reduce((m, r) => m + (r.endsAt.getTime() - r.startsAt.getTime()) / 60_000, 0);
    const limit = limitsFor(rules, date).maxMinutesPerDay;
    if (used + (endsAt.getTime() - startsAt.getTime()) / 60_000 > limit) {
      throw new ApiError('LIBRARY_DAILY_LIMIT', HttpStatus.CONFLICT, { usedMinutes: used, limitMinutes: limit });
    }
  }

  private async unitOfRequest(input: ReserveInput): Promise<string> {
    if (input.resourceId) {
      const r = await this.prisma.libraryResource.findFirst({ where: { id: input.resourceId, active: true }, select: { unitId: true } });
      if (!r) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      return r.unitId;
    }
    if (!input.unitId) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['unitId or resourceId'] });
    await this.mustLibrary(input.unitId);
    return input.unitId;
  }

  private async mustLibrary(unitId: string): Promise<void> {
    const n = await this.prisma.unit.count({ where: { id: unitId, active: true, resources: { some: {} } } });
    if (!n) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
  }

  private async mustFind(id: string): Promise<ReservationRow> {
    return this.prisma.libraryReservation.findUniqueOrThrow({
      where: { id },
      include: { resource: { select: { id: true, name: true, zone: true, floor: true, type: true } } },
    });
  }

  private view(r: ReservationRow) {
    return {
      id: r.id,
      status: r.status,
      code: r.code,
      qrPayload: libraryQrPayload(r.id, r.code),
      startsAt: r.startsAt.toISOString(),
      endsAt: r.endsAt.toISOString(),
      resource: r.resource,
      checkedInAt: r.checkedInAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
    };
  }
}

function pickRuleNumbers(r: Record<string, unknown>): Partial<LibraryRulesConfig> {
  const out: Record<string, number> = {};
  for (const k of Object.keys(DEFAULT_LIBRARY_RULES)) if (typeof r[k] === 'number') out[k] = r[k];
  return out;
}

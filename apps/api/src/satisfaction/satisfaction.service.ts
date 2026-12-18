import { HttpStatus, Injectable } from '@nestjs/common';
import { assertUnitAccess } from '../authz/unit-scope';
import type { Principal } from '../authz/principal';
import { unitFilter } from '../authz/principal';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TrendPeriod, trendWindows } from './satisfaction-periods';

/** A visit can be rated up to 14 days after it ended. */
export const RATING_WINDOW_DAYS = 14;
const DAY_MS = 86_400_000;

export interface Score {
  count: number;
  /** Mean of 1–5 scores, 2 decimals; null when nobody rated. */
  avg: number | null;
}
export interface TrendView {
  period: TrendPeriod;
  unitId: string | null;
  periods: { from: string; to: string; complaints: Score; appointments: Score; library: Score }[];
  /** Whole window, per unit the caller may see. */
  byUnit: { unitId: string; unitName: string; complaints: Score; appointments: Score; library: Score }[];
  /** Whole window, complaints per category. */
  byCategory: { categoryId: string; categoryName: string; count: number; avg: number | null }[];
}

type Row = { bucket: number; unit_id: string | null; category_id?: string | null; n: number; total: number };

const score = (n: number, total: number): Score => ({ count: n, avg: n ? Math.round((total / n) * 100) / 100 : null });

/**
 * Visit satisfaction for appointments and library reservations, and the satisfaction trend for the panel (K-115).
 * Scores only (1–5), never free text: a note would be personal data to moderate and keep (complaints already have
 * their own moderated note).
 */
@Injectable()
export class SatisfactionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  async rateAppointment(p: Principal, id: string, value: number): Promise<{ id: string; score: number; ratedAt: Date }> {
    const now = this.clock.now();
    const a = await this.prisma.appointment.findUnique({ where: { id }, select: { userId: true, status: true, satisfactionScore: true, slot: { select: { endsAt: true } } } });
    if (!a || a.userId !== p.userId) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    if (a.satisfactionScore !== null) throw new ApiError('RATING_ALREADY_GIVEN', HttpStatus.CONFLICT);
    if (a.status !== 'COMPLETED' || now.getTime() - a.slot.endsAt.getTime() > RATING_WINDOW_DAYS * DAY_MS) {
      throw new ApiError('RATING_NOT_ALLOWED', HttpStatus.CONFLICT);
    }
    // Conditional update: two taps at once store one score.
    const { count } = await this.prisma.appointment.updateMany({ where: { id, satisfactionScore: null }, data: { satisfactionScore: value, ratedAt: now } });
    if (count !== 1) throw new ApiError('RATING_ALREADY_GIVEN', HttpStatus.CONFLICT);
    return { id, score: value, ratedAt: now };
  }

  async rateLibraryReservation(p: Principal, id: string, value: number): Promise<{ id: string; score: number; ratedAt: Date }> {
    const now = this.clock.now();
    const r = await this.prisma.libraryReservation.findUnique({ where: { id }, select: { userId: true, status: true, endsAt: true, satisfactionScore: true } });
    if (!r || r.userId !== p.userId) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    if (r.satisfactionScore !== null) throw new ApiError('RATING_ALREADY_GIVEN', HttpStatus.CONFLICT);
    const used = r.status === 'COMPLETED' || r.status === 'CHECKED_IN';
    if (!used || r.endsAt > now || now.getTime() - r.endsAt.getTime() > RATING_WINDOW_DAYS * DAY_MS) {
      throw new ApiError('RATING_NOT_ALLOWED', HttpStatus.CONFLICT);
    }
    const { count } = await this.prisma.libraryReservation.updateMany({ where: { id, satisfactionScore: null }, data: { satisfactionScore: value, ratedAt: now } });
    if (count !== 1) throw new ApiError('RATING_ALREADY_GIVEN', HttpStatus.CONFLICT);
    return { id, score: value, ratedAt: now };
  }

  /** Last `count` weeks/months: complaints (rated at closing), appointments and library visits; unit-scoped. */
  async trend(p: Principal, q: { period?: TrendPeriod; count?: number; unitId?: string }): Promise<TrendView> {
    const period = q.period ?? 'month';
    const windows = trendWindows(period, q.count ?? 6, this.clock.now());
    if (q.unitId) assertUnitAccess(p, q.unitId);
    const scope = q.unitId ? [q.unitId] : unitFilter(p);
    const start = windows[0].start;
    const end = windows[windows.length - 1].end;
    const edges = windows.slice(1).map((w) => w.start);
    const units = scope === null ? Prisma.sql`TRUE` : scope.length ? Prisma.sql`unit_id IN (${Prisma.join(scope.map((u) => Prisma.sql`${u}::uuid`))})` : Prisma.sql`FALSE`;
    // width_bucket over the period edges gives the window index (0 = first) without one query per period.
    const bucket = (col: string) =>
      edges.length ? Prisma.sql`width_bucket(${Prisma.raw(col)}, ${edges}::timestamptz[])` : Prisma.sql`0`;

    const [c, a, l] = await Promise.all([
      this.prisma.$queryRaw<Row[]>`
        SELECT ${bucket('closed_at')} AS bucket, unit_id::text, category_id::text, count(*)::int AS n, sum(satisfaction_score)::int AS total
        FROM complaints WHERE satisfaction_score IS NOT NULL AND deleted_at IS NULL AND closed_at >= ${start} AND closed_at < ${end} AND ${units}
        GROUP BY 1, 2, 3`,
      this.prisma.$queryRaw<Row[]>`
        SELECT ${bucket('rated_at')} AS bucket, unit_id::text, count(*)::int AS n, sum(satisfaction_score)::int AS total
        FROM appointments WHERE satisfaction_score IS NOT NULL AND rated_at >= ${start} AND rated_at < ${end} AND ${units}
        GROUP BY 1, 2`,
      this.prisma.$queryRaw<Row[]>`
        SELECT ${bucket('rated_at')} AS bucket, unit_id::text, count(*)::int AS n, sum(satisfaction_score)::int AS total
        FROM library_reservations WHERE satisfaction_score IS NOT NULL AND rated_at >= ${start} AND rated_at < ${end} AND ${units}
        GROUP BY 1, 2`,
    ]);

    const sum = (rows: Row[], pick: (r: Row) => boolean): Score => {
      const hit = rows.filter(pick);
      return score(hit.reduce((x, r) => x + r.n, 0), hit.reduce((x, r) => x + r.total, 0));
    };
    const unitIds = [...new Set([...c, ...a, ...l].map((r) => r.unit_id).filter((u): u is string => !!u))];
    const categoryIds = [...new Set(c.map((r) => r.category_id).filter((x): x is string => !!x))];
    const [unitRows, categoryRows] = await Promise.all([
      unitIds.length ? this.prisma.unit.findMany({ where: { id: { in: unitIds } }, select: { id: true, name: true } }) : [],
      categoryIds.length ? this.prisma.complaintCategory.findMany({ where: { id: { in: categoryIds } }, select: { id: true, name: true } }) : [],
    ]);
    const unitName = new Map(unitRows.map((u) => [u.id, u.name]));
    const categoryName = new Map(categoryRows.map((x) => [x.id, x.name]));

    return {
      period,
      unitId: q.unitId ?? null,
      periods: windows.map((w, i) => ({
        from: w.from,
        to: w.to,
        complaints: sum(c, (r) => Number(r.bucket) === i),
        appointments: sum(a, (r) => Number(r.bucket) === i),
        library: sum(l, (r) => Number(r.bucket) === i),
      })),
      byUnit: unitIds
        .map((u) => ({
          unitId: u,
          unitName: unitName.get(u) ?? '',
          complaints: sum(c, (r) => r.unit_id === u),
          appointments: sum(a, (r) => r.unit_id === u),
          library: sum(l, (r) => r.unit_id === u),
        }))
        .sort((x, y) => x.unitName.localeCompare(y.unitName, 'tr')),
      byCategory: categoryIds
        .map((id) => ({ categoryId: id, categoryName: categoryName.get(id) ?? '', ...sum(c, (r) => r.category_id === id) }))
        .sort((x, y) => y.count - x.count),
    };
  }
}

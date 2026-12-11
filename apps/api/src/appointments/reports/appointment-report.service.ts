import { HttpStatus, Injectable } from '@nestjs/common';
import { canAccessUnit, Principal, unitFilter } from '../../authz';
import { ApiError } from '../../common/api-error';
import { Clock } from '../../common/clock';
import { toXlsx, XlsxCell } from '../../common/xlsx';
import { toCsv } from '../../complaints/reports/csv';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { addDays, isLocalDate, LocalDate, localDateOf, localDayBounds, weekdayOf } from '../local-time';
import { REPORT_TR } from './report.tr';

export const MAX_REPORT_DAYS = 366;
const TZ = 'Europe/Istanbul';

export type ReportPeriod = 'week' | 'month';
export interface ReportQuery {
  period?: ReportPeriod;
  /** Any day inside the wanted week/month (default today). */
  date?: string;
  /** Explicit inclusive range; overrides period/date. */
  from?: string;
  to?: string;
  unitId?: string;
}

export interface Counts {
  total: number;
  booked: number;
  completed: number;
  noShow: number;
  cancelledByUser: number;
  cancelledByUnit: number;
  offeredCapacity: number;
  /** (booked + completed + noShow) / offered capacity; null when nothing was offered. */
  utilizationPct: number | null;
  /** noShow / (completed + noShow); null before anything happened. */
  noShowRatePct: number | null;
}

interface StatusRow {
  unit_id: string;
  service_id: string;
  status: string;
  channel: string;
  n: number;
}

/**
 * Weekly / monthly appointment report for the panel and the mayor's summary (CLAUDE.md §8.1, §16;
 * docs/KARARLAR.md K-038). Aggregates only — no names, phone numbers or notes — scoped like every
 * other unit view (STAFF-level unit membership; admins see all). Appointments are counted on the
 * day of their slot (Istanbul time), not the day they were booked.
 */
@Injectable()
export class AppointmentReportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  async summary(p: Principal, q: ReportQuery) {
    const range = this.range(q);
    const units = this.scope(p, q.unitId);
    const { start } = localDayBounds(range.from);
    const { end } = localDayBounds(range.to);
    const scope = (col: Prisma.Sql) => (units === null ? Prisma.empty : Prisma.sql`AND ${col} = ANY(${units}::uuid[])`);

    const [statusRows, capacityRows, dayRows, hourRows, libRows, libHourRows] = await Promise.all([
      this.prisma.$queryRaw<StatusRow[]>`
        SELECT a.unit_id::text, a.service_id::text, a.status::text, a.channel::text, count(*)::int AS n
          FROM appointments a JOIN appointment_slots s ON s.id = a.slot_id
         WHERE s.starts_at >= ${start} AND s.starts_at < ${end} ${scope(Prisma.sql`a.unit_id`)}
         GROUP BY 1, 2, 3, 4`,
      this.prisma.$queryRaw<{ unit_id: string; service_id: string; capacity: number }[]>`
        SELECT sv.unit_id::text, s.service_id::text, sum(s.capacity)::int AS capacity
          FROM appointment_slots s JOIN services sv ON sv.id = s.service_id
         WHERE s.status = 'OPEN' AND s.starts_at >= ${start} AND s.starts_at < ${end} ${scope(Prisma.sql`sv.unit_id`)}
         GROUP BY 1, 2`,
      this.prisma.$queryRaw<{ day: string; status: string; n: number }[]>`
        SELECT to_char(s.starts_at AT TIME ZONE ${TZ}, 'YYYY-MM-DD') AS day, a.status::text, count(*)::int AS n
          FROM appointments a JOIN appointment_slots s ON s.id = a.slot_id
         WHERE s.starts_at >= ${start} AND s.starts_at < ${end} ${scope(Prisma.sql`a.unit_id`)}
         GROUP BY 1, 2`,
      this.prisma.$queryRaw<{ hour: number; n: number }[]>`
        SELECT extract(hour FROM s.starts_at AT TIME ZONE ${TZ})::int AS hour, count(*)::int AS n
          FROM appointments a JOIN appointment_slots s ON s.id = a.slot_id
         WHERE s.starts_at >= ${start} AND s.starts_at < ${end} AND a.status IN ('BOOKED', 'COMPLETED', 'NO_SHOW')
               ${scope(Prisma.sql`a.unit_id`)}
         GROUP BY 1`,
      this.prisma.$queryRaw<{ unit_id: string; status: string; n: number; minutes: number }[]>`
        SELECT r.unit_id::text, r.status::text, count(*)::int AS n,
               coalesce(sum(extract(epoch FROM (r.ends_at - r.starts_at)) / 60), 0)::int AS minutes
          FROM library_reservations r
         WHERE r.starts_at >= ${start} AND r.starts_at < ${end} ${scope(Prisma.sql`r.unit_id`)}
         GROUP BY 1, 2`,
      this.prisma.$queryRaw<{ hour: number; n: number }[]>`
        SELECT extract(hour FROM r.starts_at AT TIME ZONE ${TZ})::int AS hour, count(*)::int AS n
          FROM library_reservations r
         WHERE r.starts_at >= ${start} AND r.starts_at < ${end} AND r.status IN ('BOOKED', 'CHECKED_IN', 'COMPLETED')
               ${scope(Prisma.sql`r.unit_id`)}
         GROUP BY 1`,
    ]);

    const unitIds = new Set([...statusRows, ...capacityRows, ...libRows].map((r) => r.unit_id));
    const serviceIds = new Set([...statusRows, ...capacityRows].map((r) => r.service_id));
    const [unitNames, serviceNames] = await Promise.all([
      this.prisma.unit.findMany({ where: { id: { in: [...unitIds] } }, select: { id: true, name: true } }),
      this.prisma.service.findMany({ where: { id: { in: [...serviceIds] } }, select: { id: true, name: true } }),
    ]);
    const unitName = new Map(unitNames.map((u) => [u.id, u.name]));
    const serviceName = new Map(serviceNames.map((s) => [s.id, s.name]));

    const byService = new Map<string, { unitId: string; raw: RawCounts }>();
    const byUnit = new Map<string, RawCounts>();
    const totals = emptyRaw();
    const channels = { APP: 0, PHONE: 0, WALK_IN: 0 } as Record<string, number>;
    for (const r of statusRows) {
      const svc = byService.get(r.service_id) ?? { unitId: r.unit_id, raw: emptyRaw() };
      byService.set(r.service_id, svc);
      const unit = byUnit.get(r.unit_id) ?? emptyRaw();
      byUnit.set(r.unit_id, unit);
      for (const c of [svc.raw, unit, totals]) addStatus(c, r.status, r.n);
      channels[r.channel] = (channels[r.channel] ?? 0) + r.n;
    }
    for (const r of capacityRows) {
      const svc = byService.get(r.service_id) ?? { unitId: r.unit_id, raw: emptyRaw() };
      byService.set(r.service_id, svc);
      const unit = byUnit.get(r.unit_id) ?? emptyRaw();
      byUnit.set(r.unit_id, unit);
      for (const c of [svc.raw, unit, totals]) c.offeredCapacity += r.capacity;
    }

    const days = new Map<string, { total: number; completed: number; noShow: number; cancelled: number }>();
    for (let d = range.from; d <= range.to; d = addDays(d, 1)) days.set(d, { total: 0, completed: 0, noShow: 0, cancelled: 0 });
    for (const r of dayRows) {
      const d = days.get(r.day);
      if (!d) continue;
      d.total += r.n;
      if (r.status === 'COMPLETED') d.completed += r.n;
      else if (r.status === 'NO_SHOW') d.noShow += r.n;
      else if (r.status.startsWith('CANCELLED')) d.cancelled += r.n;
    }

    const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, appointments: 0, libraryReservations: 0 }));
    for (const r of hourRows) hours[r.hour].appointments = r.n;
    for (const r of libHourRows) hours[r.hour].libraryReservations = r.n;

    const libUnits = new Map<string, LibraryCounts>();
    for (const r of libRows) {
      const c = libUnits.get(r.unit_id) ?? emptyLibrary();
      libUnits.set(r.unit_id, c);
      c.total += r.n;
      if (r.status === 'CHECKED_IN' || r.status === 'COMPLETED') {
        c.checkedIn += r.n;
        c.usedMinutes += r.minutes;
      } else if (r.status === 'RELEASED_NO_SHOW') c.noShow += r.n;
      else if (r.status === 'CANCELLED') c.cancelled += r.n;
      else if (r.status === 'BOOKED') c.booked += r.n;
    }

    const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name, 'tr');
    return {
      ...range,
      generatedAt: this.clock.now().toISOString(),
      totals: { ...finish(totals), byChannel: channels },
      units: [...byUnit].map(([id, raw]) => ({ unitId: id, name: unitName.get(id) ?? '?', ...finish(raw) })).sort(byName),
      services: [...byService]
        .map(([id, s]) => ({ serviceId: id, unitId: s.unitId, unitName: unitName.get(s.unitId) ?? '?', name: serviceName.get(id) ?? '?', ...finish(s.raw) }))
        .sort((a, b) => a.unitName.localeCompare(b.unitName, 'tr') || a.name.localeCompare(b.name, 'tr')),
      days: [...days].map(([date, d]) => ({ date, ...d })),
      hours,
      library: [...libUnits]
        .map(([id, c]) => ({
          unitId: id,
          name: unitName.get(id) ?? '?',
          ...c,
          usedHours: Math.round(c.usedMinutes / 6) / 10,
          noShowRatePct: pct(c.noShow, c.noShow + c.checkedIn),
        }))
        .sort(byName),
    };
  }

  async exportCsv(p: Principal, q: ReportQuery): Promise<{ filename: string; body: string }> {
    const r = await this.summary(p, q);
    const body = toCsv(
      [REPORT_TR.unit, REPORT_TR.service, ...REPORT_TR.counts],
      r.services.map((s) => [s.unitName, s.name, ...countCells(s)]),
    );
    return { filename: REPORT_TR.filename('csv', r.from, r.to), body };
  }

  async exportXlsx(p: Principal, q: ReportQuery): Promise<{ filename: string; body: Buffer }> {
    const r = await this.summary(p, q);
    const t = REPORT_TR.summary;
    const body = toXlsx([
      {
        name: REPORT_TR.sheets.summary,
        rows: [
          [...t.header],
          [t.period, `${r.from} – ${r.to}`],
          [t.generatedAt, r.generatedAt],
          [t.total, r.totals.total],
          [t.booked, r.totals.booked],
          [t.completed, r.totals.completed],
          [t.noShow, r.totals.noShow],
          [t.cancelledByUser, r.totals.cancelledByUser],
          [t.cancelledByUnit, r.totals.cancelledByUnit],
          [t.offeredCapacity, r.totals.offeredCapacity],
          [t.utilizationPct, r.totals.utilizationPct],
          [t.noShowRatePct, r.totals.noShowRatePct],
          [t.channelApp, r.totals.byChannel.APP ?? 0],
          [t.channelPhone, r.totals.byChannel.PHONE ?? 0],
          [t.channelWalkIn, r.totals.byChannel.WALK_IN ?? 0],
        ],
      },
      { name: REPORT_TR.sheets.units, rows: [[REPORT_TR.unit, ...REPORT_TR.counts], ...r.units.map((u) => [u.name, ...countCells(u)])] },
      {
        name: REPORT_TR.sheets.services,
        rows: [[REPORT_TR.unit, REPORT_TR.service, ...REPORT_TR.counts], ...r.services.map((s) => [s.unitName, s.name, ...countCells(s)])],
      },
      { name: REPORT_TR.sheets.days, rows: [[REPORT_TR.date, ...REPORT_TR.dayCols], ...r.days.map((d) => [d.date, d.total, d.completed, d.noShow, d.cancelled])] },
      {
        name: REPORT_TR.sheets.hours,
        rows: [[REPORT_TR.hour, ...REPORT_TR.hourCols], ...r.hours.map((h) => [`${String(h.hour).padStart(2, '0')}:00`, h.appointments, h.libraryReservations])],
      },
      {
        name: REPORT_TR.sheets.library,
        rows: [
          [...REPORT_TR.library.header],
          ...r.library.map((l): XlsxCell[] => [l.name, l.total, l.checkedIn, l.noShow, l.cancelled, l.booked, l.noShowRatePct, l.usedHours]),
        ],
      },
    ]);
    return { filename: REPORT_TR.filename('xlsx', r.from, r.to), body };
  }

  /** Week = Monday–Sunday containing `date`; month = the calendar month; or an explicit range. */
  range(q: ReportQuery): { period: ReportPeriod | 'custom'; from: LocalDate; to: LocalDate } {
    const bad = () => new ApiError('DATE_RANGE_INVALID', HttpStatus.BAD_REQUEST);
    if (q.from || q.to) {
      if (!q.from || !q.to || !isLocalDate(q.from) || !isLocalDate(q.to) || q.from > q.to) throw bad();
      if ((Date.parse(q.to) - Date.parse(q.from)) / 86_400_000 >= MAX_REPORT_DAYS) throw bad();
      return { period: 'custom', from: q.from, to: q.to };
    }
    const anchor = q.date ?? localDateOf(this.clock.now());
    if (!isLocalDate(anchor)) throw bad();
    if ((q.period ?? 'week') === 'week') {
      const from = addDays(anchor, -weekdayOf(anchor));
      return { period: 'week', from, to: addDays(from, 6) };
    }
    const from = `${anchor.slice(0, 7)}-01`;
    const nextMonth = new Date(Date.UTC(Number(anchor.slice(0, 4)), Number(anchor.slice(5, 7)), 1)).toISOString().slice(0, 10);
    return { period: 'month', from, to: addDays(nextMonth, -1) };
  }

  /** null = all units; otherwise the unit ids to include. A unit outside the caller's scope is 404. */
  private scope(p: Principal, unitId: string | undefined): string[] | null {
    if (unitId) {
      if (!canAccessUnit(p, unitId)) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      return [unitId];
    }
    const allowed = unitFilter(p);
    return allowed === null ? null : [...allowed];
  }
}

type RawCounts = Omit<Counts, 'utilizationPct' | 'noShowRatePct'>;
interface LibraryCounts {
  total: number;
  checkedIn: number;
  noShow: number;
  cancelled: number;
  booked: number;
  usedMinutes: number;
}

function emptyRaw(): RawCounts {
  return { total: 0, booked: 0, completed: 0, noShow: 0, cancelledByUser: 0, cancelledByUnit: 0, offeredCapacity: 0 };
}

function emptyLibrary(): LibraryCounts {
  return { total: 0, checkedIn: 0, noShow: 0, cancelled: 0, booked: 0, usedMinutes: 0 };
}

function addStatus(c: RawCounts, status: string, n: number): void {
  c.total += n;
  if (status === 'BOOKED') c.booked += n;
  else if (status === 'COMPLETED') c.completed += n;
  else if (status === 'NO_SHOW') c.noShow += n;
  else if (status === 'CANCELLED_BY_USER') c.cancelledByUser += n;
  else if (status === 'CANCELLED_BY_UNIT') c.cancelledByUnit += n;
}

function pct(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part / whole) * 1000) / 10 : null;
}

function finish(c: RawCounts): Counts {
  return {
    ...c,
    utilizationPct: pct(c.booked + c.completed + c.noShow, c.offeredCapacity),
    noShowRatePct: pct(c.noShow, c.completed + c.noShow),
  };
}

function countCells(c: Counts): XlsxCell[] {
  return [c.total, c.booked, c.completed, c.noShow, c.cancelledByUser, c.cancelledByUnit, c.offeredCapacity, c.utilizationPct, c.noShowRatePct];
}

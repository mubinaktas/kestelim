import { HttpStatus, Injectable } from '@nestjs/common';
import { hasAllUnitsAccess, Principal, unitFilter } from '../../authz';
import { ApiError } from '../../common/api-error';
import { Clock } from '../../common/clock';
import { istanbulDate, istanbulDayBounds } from '../../common/istanbul-time';
import { ComplaintRepository, MapRow, ReportRow, ReportScope } from '../complaint.repositories';
import { computeComplaintStats, ComplaintStats, isOpenStatus } from './complaint-stats';
import { toCsv } from './csv';

export const MAX_REPORT_DAYS = 366;
export const MAX_EXPORT_ROWS = 50_000;

/** The map shows at most this many, the newest; more would not be readable. */
export const MAX_MAP_ROWS = 5_000;

export interface ReportRange {
  from: string;
  to: string;
}

export interface ComplaintMapItem extends MapRow {
  categoryName: string | null;
  unitName: string | null;
  neighborhoodName: string | null;
  /** Still open after its SLA. */
  overdue: boolean;
}

export interface ComplaintMap extends ReportRange {
  items: ComplaintMapItem[];
  /** True when the window holds more than MAX_MAP_ROWS and the oldest were left out. */
  truncated: boolean;
}

const STATUS_TR: Record<ReportRow['status'], string> = {
  RECEIVED: 'Alındı',
  TRIAGED: 'İnceleniyor',
  ASSIGNED: 'Birime atandı',
  IN_PROGRESS: 'Çalışılıyor',
  RESOLVED: 'Çözüldü',
  CLOSED: 'Kapandı',
  REJECTED: 'Reddedildi',
  REOPENED: 'Yeniden açıldı',
};

const PRIORITY_TR: Record<ReportRow['priority'], string> = { LOW: 'Düşük', NORMAL: 'Normal', HIGH: 'Yüksek', URGENT: 'Acil' };

/**
 * Panel reports (CLAUDE.md §8.1 "Raporlar"; §16 belediye başkanına sunulabilir özet). Scoped exactly
 * like the inbox; contain no complaint text and no personal data.
 */
@Injectable()
export class ComplaintReportService {
  constructor(
    private readonly repo: ComplaintRepository,
    private readonly clock: Clock,
  ) {}

  async stats(p: Principal, range: Partial<ReportRange>): Promise<ReportRange & ComplaintStats> {
    const r = this.range(range);
    const rows = await this.rows(p, r, MAX_EXPORT_ROWS);
    const names = await this.names(rows);
    return { ...r, ...computeComplaintStats(rows, names, this.clock.now()) };
  }

  async exportCsv(p: Principal, range: Partial<ReportRange>): Promise<{ filename: string; csv: string }> {
    const r = this.range(range);
    const rows = await this.rows(p, r, MAX_EXPORT_ROWS);
    const names = await this.names(rows);
    const fmt = (d: Date | null) => (d ? `${istanbulDate(d)} ${d.toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' })}` : null);
    const csv = toCsv(
      ['Takip no', 'Tarih', 'Konu', 'Birim', 'Mahalle', 'Durum', 'Öncelik', 'Çözüm tarihi', 'SLA bitişi', 'Puan', 'Destek'],
      rows.map((row) => [
        row.trackingNo,
        fmt(row.createdAt),
        names.categories.get(row.categoryId) ?? null,
        row.unitId ? (names.units.get(row.unitId) ?? null) : null,
        row.neighborhoodId ? (names.neighborhoods.get(row.neighborhoodId) ?? null) : null,
        STATUS_TR[row.status],
        PRIORITY_TR[row.priority],
        fmt(row.resolvedAt),
        fmt(row.slaDueAt),
        row.satisfactionScore,
        row.supportCount,
      ]),
    );
    return { filename: `kestelim-sikayetler-${r.from}_${r.to}.csv`, csv };
  }

  /** Where the complaints of the window are (K-255): scoped like the inbox, no text and nobody's name. */
  async map(p: Principal, range: Partial<ReportRange>): Promise<ComplaintMap> {
    const r = this.range(range);
    const found = await this.repo.mapRows(this.scope(p, r), MAX_MAP_ROWS + 1);
    const rows = found.slice(0, MAX_MAP_ROWS);
    const names = await this.names(rows);
    const now = this.clock.now();
    return {
      ...r,
      truncated: found.length > rows.length,
      items: rows.map((row) => ({
        ...row,
        categoryName: names.categories.get(row.categoryId) ?? null,
        unitName: row.unitId ? (names.units.get(row.unitId) ?? null) : null,
        neighborhoodName: row.neighborhoodId ? (names.neighborhoods.get(row.neighborhoodId) ?? null) : null,
        overdue: isOpenStatus(row.status) && row.slaDueAt < now,
      })),
    };
  }

  /** Default: the last 30 Istanbul days including today. */
  private range(range: Partial<ReportRange>): ReportRange {
    const today = istanbulDate(this.clock.now());
    const to = range.to ?? today;
    const from = range.from ?? shiftDays(to, -29);
    if (!istanbulDayBounds(from) || !istanbulDayBounds(to) || from > to || daysBetween(from, to) >= MAX_REPORT_DAYS) {
      throw new ApiError('DATE_RANGE_INVALID', HttpStatus.BAD_REQUEST);
    }
    return { from, to };
  }

  private rows(p: Principal, r: ReportRange, take: number): Promise<ReportRow[]> {
    return this.repo.reportRows(this.scope(p, r), take);
  }

  private scope(p: Principal, r: ReportRange): ReportScope {
    return {
      unitIds: unitFilter(p),
      includeUnassigned: hasAllUnitsAccess(p),
      createdFrom: istanbulDayBounds(r.from)!.start,
      createdTo: istanbulDayBounds(r.to)!.end,
    };
  }

  private names(rows: Pick<ReportRow, 'categoryId' | 'unitId' | 'neighborhoodId'>[]) {
    const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => x !== null))];
    return this.repo.lookupNames({
      categoryIds: uniq(rows.map((r) => r.categoryId)),
      unitIds: uniq(rows.map((r) => r.unitId)),
      neighborhoodIds: uniq(rows.map((r) => r.neighborhoodId)),
    });
  }
}

function shiftDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

import type { ReportRow } from '../complaint.repositories';
import { COMPLAINT_STATUSES, ComplaintStatus } from '../complaint.types';

export interface CountByKey {
  id: string | null;
  name: string | null;
  count: number;
}

export interface ComplaintStats {
  total: number;
  byStatus: Record<ComplaintStatus, number>;
  byCategory: CountByKey[];
  byUnit: CountByKey[];
  byNeighborhood: CountByKey[];
  /** Complaints that reached RESOLVED (resolved_at set) in the window. */
  resolved: number;
  /** Hours from submission to resolution; null when nothing was resolved. */
  resolutionHours: { average: number | null; median: number | null };
  /** Share of resolved complaints resolved before their SLA ended (0–1); null if none resolved. */
  slaMetRate: number | null;
  /** Open complaints already past their SLA at `now`. */
  openOverdue: number;
  satisfaction: { count: number; average: number | null; distribution: Record<'1' | '2' | '3' | '4' | '5', number> };
}

const OPEN = new Set<ComplaintStatus>(['RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED']);
export const isOpenStatus = (s: ComplaintStatus): boolean => OPEN.has(s);
const round1 = (n: number) => Math.round(n * 10) / 10;

function countBy(rows: ReportRow[], key: (r: ReportRow) => string | null, names: Map<string, string>): CountByKey[] {
  const counts = new Map<string | null, number>();
  for (const r of rows) counts.set(key(r), (counts.get(key(r)) ?? 0) + 1);
  return [...counts]
    .map(([id, count]) => ({ id, name: id ? (names.get(id) ?? null) : null, count }))
    .sort((a, b) => b.count - a.count || (a.name ?? '').localeCompare(b.name ?? '', 'tr'));
}

/** Pure aggregation for the panel report (CLAUDE.md §8.1, §16 rapor örneği). */
export function computeComplaintStats(
  rows: ReportRow[],
  names: { categories: Map<string, string>; units: Map<string, string>; neighborhoods: Map<string, string> },
  now: Date,
): ComplaintStats {
  const byStatus = Object.fromEntries(COMPLAINT_STATUSES.map((s) => [s, 0])) as Record<ComplaintStatus, number>;
  for (const r of rows) byStatus[r.status]++;

  const resolved = rows.filter((r) => r.resolvedAt !== null);
  const hours = resolved
    .map((r) => (r.resolvedAt!.getTime() - r.createdAt.getTime()) / 3_600_000)
    .sort((a, b) => a - b);
  const median =
    hours.length === 0
      ? null
      : hours.length % 2
        ? hours[(hours.length - 1) / 2]
        : (hours[hours.length / 2 - 1] + hours[hours.length / 2]) / 2;

  const scores = rows.map((r) => r.satisfactionScore).filter((s): s is number => s !== null);
  const distribution = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
  for (const s of scores) distribution[String(s) as keyof typeof distribution]++;

  return {
    total: rows.length,
    byStatus,
    byCategory: countBy(rows, (r) => r.categoryId, names.categories),
    byUnit: countBy(rows, (r) => r.unitId, names.units),
    byNeighborhood: countBy(rows, (r) => r.neighborhoodId, names.neighborhoods),
    resolved: resolved.length,
    resolutionHours: {
      average: hours.length ? round1(hours.reduce((a, b) => a + b, 0) / hours.length) : null,
      median: median === null ? null : round1(median),
    },
    slaMetRate: resolved.length
      ? Math.round((resolved.filter((r) => r.resolvedAt! <= r.slaDueAt).length / resolved.length) * 1000) / 1000
      : null,
    openOverdue: rows.filter((r) => OPEN.has(r.status) && r.slaDueAt < now).length,
    satisfaction: {
      count: scores.length,
      average: scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100 : null,
      distribution,
    },
  };
}

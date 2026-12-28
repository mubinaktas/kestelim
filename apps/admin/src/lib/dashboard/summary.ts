/**
 * Panel home summary (`GET /admin/dashboard/summary`, K-079): today's appointments, open / overdue complaints and
 * satisfaction, scoped to the caller's units on the API. Types follow apps/api dashboard.service.ts.
 */
export type DashboardSummary = {
  date: string;
  generatedAt: string;
  scope: 'ALL_UNITS' | 'OWN_UNITS';
  appointments: { total: number; booked: number; completed: number; noShow: number; cancelled: number };
  complaints: { receivedToday: number; open: number; slaOverdue: number; awaitingModeration: number };
  satisfaction: { last30DaysAverage: number | null; ratings: number };
};

/** The API's `@StaffAuth` list for the summary: everybody except CONTENT_EDITOR. */
const SUMMARY_ROLES = ['STAFF', 'UNIT_MANAGER', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'];
export const canSeeSummary = (role: string): boolean => SUMMARY_ROLES.includes(role);

export type Attention = { key: 'slaOverdue' | 'awaitingModeration'; count: number };

/** Things that need somebody today, most urgent first. Moderation is only shown to managers (they can act on it). */
export function attention(s: DashboardSummary, { manager }: { manager: boolean }): Attention[] {
  const out: Attention[] = [];
  if (s.complaints.slaOverdue > 0) out.push({ key: 'slaOverdue', count: s.complaints.slaOverdue });
  if (manager && s.complaints.awaitingModeration > 0) out.push({ key: 'awaitingModeration', count: s.complaints.awaitingModeration });
  return out;
}

export type CountRow = { id: string | null; name: string | null; count: number };
/** The part of `GET /admin/complaint-reports/summary` that the home page shows. */
export type MonthStats = { total: number; byCategory: CountRow[]; byNeighborhood: CountRow[]; resolved: number; slaMetRate: number | null };

/** The [take] largest rows with their length against the longest one (whole percent, never invisible). */
export function topRows(rows: CountRow[], unknown: string, take = 5): Array<{ name: string; count: number; width: number }> {
  const top = rows.filter((r) => r.count > 0).sort((a, b) => b.count - a.count).slice(0, take);
  return top.map((r) => ({ name: r.name ?? unknown, count: r.count, width: Math.max(3, Math.round((r.count / top[0].count) * 100)) }));
}

/** `4,3` (Turkish decimal comma) or null when nobody rated in the last 30 days. */
export function formatAverage(avg: number | null): string | null {
  return avg === null || !Number.isFinite(avg) ? null : avg.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** Share of today's appointments that did not happen, as a whole percent; null when nothing is scheduled. */
export function noShowShare(a: DashboardSummary['appointments']): number | null {
  const finished = a.completed + a.noShow;
  return finished > 0 ? Math.round((a.noShow / finished) * 100) : null;
}

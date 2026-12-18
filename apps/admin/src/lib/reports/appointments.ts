/**
 * Appointment & library usage report (apps/api appointment-reports, K-038; panel K-146). Pure helpers: which query
 * the filter form sends (same rules as AppointmentReportService.range) and how numbers are shown.
 */
export type Counts = {
  total: number;
  booked: number;
  completed: number;
  noShow: number;
  cancelledByUser: number;
  cancelledByUnit: number;
  offeredCapacity: number;
  utilizationPct: number | null;
  noShowRatePct: number | null;
};
export type LibraryUse = { unitId: string; name: string; total: number; checkedIn: number; noShow: number; cancelled: number; booked: number; usedMinutes: number; usedHours: number; noShowRatePct: number | null };
export type AppointmentReport = {
  period: 'week' | 'month' | 'custom';
  from: string;
  to: string;
  generatedAt: string;
  totals: Counts & { byChannel: Record<string, number> };
  units: Array<Counts & { unitId: string; name: string }>;
  services: Array<Counts & { serviceId: string; unitId: string; unitName: string; name: string }>;
  days: Array<{ date: string; total: number; completed: number; noShow: number; cancelled: number }>;
  hours: Array<{ hour: number; appointments: number; libraryReservations: number }>;
  library: LibraryUse[];
};

export type Period = 'week' | 'month' | 'custom';
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS = 366;

const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const validDay = (d: string) => DAY.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(Date.parse(`${d}T00:00:00Z`)).toISOString().startsWith(d);

/**
 * Query for `GET /admin/appointment-reports/summary`. A broken custom range (missing day, reversed, longer than
 * 366 days) falls back to the week of `today` and says so (`fixed`), instead of an API error page.
 */
export function reportQuery(input: { period: string; date: string; from: string; to: string; unitId: string }, today: string): { query: Record<string, string>; period: Period; fixed: boolean } {
  const unit: Record<string, string> = input.unitId ? { unitId: input.unitId } : {};
  if (input.period === 'custom') {
    const ok = validDay(input.from) && validDay(input.to) && input.from <= input.to && (Date.parse(input.to) - Date.parse(input.from)) / 86400000 < MAX_DAYS;
    if (ok) return { query: { from: input.from, to: input.to, ...unit }, period: 'custom', fixed: false };
    return { query: { period: 'week', date: today, ...unit }, period: 'week', fixed: true };
  }
  const period: Period = input.period === 'month' ? 'month' : 'week';
  const date = validDay(input.date) ? input.date : today;
  return { query: { period, date, ...unit }, period, fixed: false };
}

/** Anchor day of the previous / next week or month. */
export function shiftAnchor(period: 'week' | 'month', date: string, dir: -1 | 1): string {
  if (period === 'week') return addDays(date, 7 * dir);
  const y = Number(date.slice(0, 4));
  const m = Number(date.slice(5, 7)) - 1 + dir;
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
}

/** 87 → "%87"; null → "—". The API already gives percentages (0-100). */
export const pct = (v: number | null): string => (v === null ? '—' : `%${Math.round(v)}`);

/** Busiest hours (appointments + library together), at most `n`, only hours with any use; ties keep clock order. */
export function busiestHours(hours: AppointmentReport['hours'], n = 5) {
  return hours
    .map((h) => ({ ...h, sum: h.appointments + h.libraryReservations }))
    .filter((h) => h.sum > 0)
    .sort((a, b) => b.sum - a.sum || a.hour - b.hour)
    .slice(0, n);
}

/** "09:00–10:00" */
export const hourLabel = (h: number): string => `${String(h).padStart(2, '0')}:00–${String((h + 1) % 24).padStart(2, '0')}:00`;

/** Average of 1-5 ratings to one decimal with a Turkish comma; null → "—". */
export const ratingLabel = (avg: number | null): string => (avg === null ? '—' : avg.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));

/** Share of each star among all ratings, 0-100 (for the text next to the bar). */
export function starShares(dist: Record<string, number>): Array<{ star: number; count: number; share: number }> {
  const total = [1, 2, 3, 4, 5].reduce((s, k) => s + (dist[String(k)] ?? 0), 0);
  return [5, 4, 3, 2, 1].map((star) => {
    const count = dist[String(star)] ?? 0;
    return { star, count, share: total ? Math.round((count / total) * 100) : 0 };
  });
}

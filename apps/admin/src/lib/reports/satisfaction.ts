/**
 * Satisfaction trend (API K-115 `GET /admin/satisfaction/trend`, panel K-160): query parsing, period labels,
 * the "few ratings" rule and the chart geometry. Pure functions so they are unit-tested without a browser.
 */

export type Score = { count: number; avg: number | null };
export type TrendPeriod = { from: string; to: string; complaints: Score; appointments: Score; library: Score };
export type SatisfactionTrend = {
  period: 'week' | 'month';
  unitId: string | null;
  periods: TrendPeriod[];
  byUnit: Array<{ unitId: string; unitName: string; complaints: Score; appointments: Score; library: Score }>;
  byCategory: Array<{ categoryId: string; categoryName: string; count: number; avg: number | null }>;
};
export const SOURCES = ['complaints', 'appointments', 'library'] as const;
export type Source = (typeof SOURCES)[number];

/** Choices offered in the form; the API allows 1–24. */
export const COUNTS = [4, 6, 8, 12, 24] as const;

/** Below this many ratings an average may reflect one or two people (K-115): the panel says "az veri". */
export const FEW_RATINGS = 5;
export const fewRatings = (s: Score): boolean => s.count > 0 && s.count < FEW_RATINGS;

/** Form input → API query. Anything unknown falls back to the API defaults (month, 6). */
export function trendQuery(input: { trend: string; n: string; unitId: string }): { period: 'week' | 'month'; count: number; query: Record<string, string> } {
  const period = input.trend === 'week' ? 'week' : 'month';
  const n = Number(input.n);
  const count = Number.isInteger(n) && n >= 1 && n <= 24 ? n : 6;
  const query: Record<string, string> = { period, count: String(count) };
  if (/^[\w-]{1,64}$/.test(input.unitId)) query.unitId = input.unitId;
  return { period, count, query };
}

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const dm = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}`;

/** "Aralık 2026" for a month, "01.12–07.12.2026" for a week (the year of the week's last day). */
export function periodLabel(p: { from: string; to: string }, period: 'week' | 'month'): string {
  if (period === 'month') return `${MONTHS[Number(p.from.slice(5, 7)) - 1]} ${p.from.slice(0, 4)}`;
  return `${dm(p.from)}–${dm(p.to)}.${p.to.slice(0, 4)}`;
}

/** Short x-axis label: "Ara" / "01.12". */
export function axisLabel(p: { from: string }, period: 'week' | 'month'): string {
  return period === 'month' ? MONTHS[Number(p.from.slice(5, 7)) - 1].slice(0, 3) : dm(p.from);
}

export const CHART = { width: 640, height: 240, left: 36, right: 16, top: 16, bottom: 32 } as const;

/** x of the i-th period (n in all), y of a 1–5 average. */
export function chartX(i: number, n: number): number {
  const inner = CHART.width - CHART.left - CHART.right;
  return n <= 1 ? CHART.left + inner / 2 : CHART.left + (inner * i) / (n - 1);
}
export function chartY(avg: number): number {
  const inner = CHART.height - CHART.top - CHART.bottom;
  return CHART.top + inner * (1 - (avg - 1) / 4);
}

/**
 * Line segments for one source: consecutive periods that both have an average are joined; a period without
 * ratings breaks the line (no interpolation — nothing invented).
 */
export function segments(periods: TrendPeriod[], source: Source): Array<Array<{ x: number; y: number; i: number }>> {
  const out: Array<Array<{ x: number; y: number; i: number }>> = [];
  let cur: Array<{ x: number; y: number; i: number }> = [];
  periods.forEach((p, i) => {
    const avg = p[source].avg;
    if (avg === null) {
      if (cur.length) out.push(cur);
      cur = [];
      return;
    }
    cur.push({ x: chartX(i, periods.length), y: chartY(avg), i });
  });
  if (cur.length) out.push(cur);
  return out;
}

/** Ratings across the whole window for one source (weighted by count); null when nobody rated. */
export function windowScore(periods: TrendPeriod[], source: Source): Score {
  let count = 0;
  let sum = 0;
  for (const p of periods) {
    const s = p[source];
    if (s.avg !== null && s.count) {
      count += s.count;
      sum += s.avg * s.count;
    }
  }
  return { count, avg: count ? Math.round((sum / count) * 100) / 100 : null };
}

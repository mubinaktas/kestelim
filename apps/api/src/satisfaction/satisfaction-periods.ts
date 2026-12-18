import { addDays, LocalDate, localDateOf, localInstant, weekdayOf } from '../appointments/local-time';

export type TrendPeriod = 'week' | 'month';

export interface PeriodWindow {
  /** First local day (inclusive). */
  from: LocalDate;
  /** Last local day (inclusive). */
  to: LocalDate;
  start: Date;
  end: Date;
}

/**
 * The last `count` Istanbul weeks (Monday–Sunday) or calendar months, oldest first, the current (unfinished) one last.
 * Pure; the trend endpoint uses it (K-115).
 */
export function trendWindows(period: TrendPeriod, count: number, now: Date): PeriodWindow[] {
  const today = localDateOf(now);
  const starts: LocalDate[] = [];
  if (period === 'week') {
    const monday = addDays(today, -weekdayOf(today));
    for (let i = count - 1; i >= 0; i--) starts.push(addDays(monday, -7 * i));
  } else {
    const [y, m] = today.split('-').map(Number);
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(y, m - 1 - i, 1));
      starts.push(d.toISOString().slice(0, 10));
    }
  }
  return starts.map((from) => {
    const next = period === 'week' ? addDays(from, 7) : nextMonth(from);
    return { from, to: addDays(next, -1), start: localInstant(from), end: localInstant(next) };
  });
}

function nextMonth(first: LocalDate): LocalDate {
  const [y, m] = first.split('-').map(Number);
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
}

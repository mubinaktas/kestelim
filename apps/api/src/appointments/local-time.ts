/**
 * Europe/Istanbul wall-clock helpers. Türkiye has used a fixed UTC+3 offset all year since
 * 2016, so local dates are computed with that offset (no DST tables needed). If that ever
 * changes, only this file changes. Dates are 'YYYY-MM-DD' strings in local time.
 */
export const ISTANBUL_OFFSET_MINUTES = 180;
const DAY_MS = 86_400_000;

export type LocalDate = string;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isLocalDate(s: string): boolean {
  const m = DATE_RE.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.toISOString().slice(0, 10) === s;
}

/** The local calendar day an instant falls on. */
export function localDateOf(at: Date): LocalDate {
  return new Date(at.getTime() + ISTANBUL_OFFSET_MINUTES * 60_000).toISOString().slice(0, 10);
}

/** UTC instant of local `date` at `minute` minutes after local midnight. */
export function localInstant(date: LocalDate, minute = 0): Date {
  if (!isLocalDate(date)) throw new Error(`invalid local date ${date}`);
  return new Date(Date.parse(`${date}T00:00:00Z`) + (minute - ISTANBUL_OFFSET_MINUTES) * 60_000);
}

export function addDays(date: LocalDate, days: number): LocalDate {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** 0 = Monday … 6 = Sunday (same convention as market_schedule and slot_templates). */
export function weekdayOf(date: LocalDate): number {
  return (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
}

/** Inclusive list of local dates. */
export function dateRange(from: LocalDate, to: LocalDate): LocalDate[] {
  const out: LocalDate[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

/** Midnight-based [start, end) instants of a local day. */
export function localDayBounds(date: LocalDate): { start: Date; end: Date } {
  return { start: localInstant(date, 0), end: localInstant(addDays(date, 1), 0) };
}

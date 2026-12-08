/**
 * Duty shift helpers for the pharmacy correction screen (K-050, K-073). Staff type Istanbul wall-clock times;
 * the API takes explicit-offset timestamps. Türkiye is UTC+3 all year (K-031), so the offset is fixed.
 */
const OFFSET = '+03:00';
const OFFSET_MS = 3 * 3600 * 1000;
export const MAX_SHIFT_HOURS = 48;

/** `2026-12-08` + `18:30` → `2026-12-08T18:30:00+03:00`, or null when either part is malformed. */
export function istanbulToIso(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const iso = `${date}T${time}:00${OFFSET}`;
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

/** Any instant → Istanbul `{ date: YYYY-MM-DD, time: HH:mm }`. */
export function istanbulParts(iso: string | number | Date): { date: string; time: string } {
  const local = new Date(new Date(iso).getTime() + OFFSET_MS).toISOString();
  return { date: local.slice(0, 10), time: local.slice(11, 16) };
}

export function todayIstanbul(now: Date = new Date()): string {
  return istanbulParts(now).date;
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
}

export type ShiftProblem = 'INCOMPLETE' | 'END_BEFORE_START' | 'TOO_LONG';

/** Same limits as the API (`SHIFT_INVALID`): end after start, at most 48 hours. */
export function checkShift(startsAt: string | null, endsAt: string | null): ShiftProblem | null {
  if (!startsAt || !endsAt) return 'INCOMPLETE';
  const ms = Date.parse(endsAt) - Date.parse(startsAt);
  if (ms <= 0) return 'END_BEFORE_START';
  if (ms > MAX_SHIFT_HOURS * 3600 * 1000) return 'TOO_LONG';
  return null;
}

/** `08.12 18:30 → 09.12 08:30` (the date is repeated only when the shift crosses midnight). */
export function shiftRange(startsAt: string, endsAt: string): string {
  const a = istanbulParts(startsAt);
  const b = istanbulParts(endsAt);
  const d = (x: string) => `${x.slice(8, 10)}.${x.slice(5, 7)}`;
  return a.date === b.date ? `${d(a.date)} ${a.time} → ${b.time}` : `${d(a.date)} ${a.time} → ${d(b.date)} ${b.time}`;
}

/** One phone per line or comma; empty entries dropped, duplicates removed, order kept. */
export function parsePhones(text: string): string[] {
  const out: string[] = [];
  for (const p of text.split(/[\n,;]+/)) {
    const v = p.trim().replace(/\s+/g, ' ');
    if (v && !out.includes(v)) out.push(v);
  }
  return out;
}

/** Optional coordinate field: empty → null, otherwise a finite number inside the given bound, else NaN. */
export function parseCoordinate(text: string, bound: 90 | 180): number | null {
  const v = text.trim().replace(',', '.');
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) && Math.abs(n) <= bound ? n : Number.NaN;
}

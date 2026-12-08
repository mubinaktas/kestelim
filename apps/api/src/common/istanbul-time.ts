/**
 * Europe/Istanbul wall-clock helpers. Instants are stored in UTC (CLAUDE.md §4); sources and users
 * speak Istanbul local time. Offsets come from the runtime's time-zone database instead of a
 * hard-coded +03:00, so a future rule change in Turkey does not silently shift duty hours.
 */
export const ISTANBUL_TZ = 'Europe/Istanbul';

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: ISTANBUL_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

export interface WallTime {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
}

function wallTimeOf(instant: Date): WallTime & { second: number } {
  const parts: Record<string, number> = {};
  for (const p of formatter.formatToParts(instant)) {
    if (p.type !== 'literal') parts[p.type] = Number(p.value);
  }
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second,
  };
}

/** Milliseconds Istanbul local time is ahead of UTC at `instant`. */
function offsetAt(instant: number): number {
  const w = wallTimeOf(new Date(instant));
  const wallAsUtc = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second);
  return wallAsUtc - Math.floor(instant / 1000) * 1000;
}

/**
 * Converts an Istanbul wall-clock time to an instant. Returns null for impossible dates
 * (31.02, 24:00) so parsers can reject them instead of silently rolling over.
 */
export function istanbulToInstant(t: WallTime): Date | null {
  const naive = Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute);
  let instant = naive - offsetAt(naive);
  const corrected = naive - offsetAt(instant);
  if (corrected !== instant) instant = corrected;
  const back = wallTimeOf(new Date(instant));
  const same =
    back.year === t.year && back.month === t.month && back.day === t.day && back.hour === t.hour && back.minute === t.minute;
  return same ? new Date(instant) : null;
}

/** Istanbul calendar day of an instant, as YYYY-MM-DD. */
export function istanbulDate(instant: Date): string {
  const w = wallTimeOf(instant);
  return `${w.year}-${String(w.month).padStart(2, '0')}-${String(w.day).padStart(2, '0')}`;
}

/** Start and end (exclusive) instants of an Istanbul calendar day given as YYYY-MM-DD. */
export function istanbulDayBounds(date: string): { start: Date; end: Date } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const start = istanbulToInstant({ year, month, day, hour: 0, minute: 0 });
  if (!start) return null;
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  const end = istanbulToInstant({
    year: next.getUTCFullYear(),
    month: next.getUTCMonth() + 1,
    day: next.getUTCDate(),
    hour: 0,
    minute: 0,
  });
  return end ? { start, end } : null;
}

/** Parses Turkish "dd.MM.yyyy HH:mm" as Istanbul local time. */
export function parseTurkishDateTime(text: string): Date | null {
  const m = /^\s*(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2})\s*$/.exec(text);
  if (!m) return null;
  return istanbulToInstant({
    day: Number(m[1]),
    month: Number(m[2]),
    year: Number(m[3]),
    hour: Number(m[4]),
    minute: Number(m[5]),
  });
}

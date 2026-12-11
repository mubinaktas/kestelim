/** Dates are stored in UTC and shown in Europe/Istanbul (CLAUDE.md §4). */
const DATE_TIME = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'Europe/Istanbul',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const t = Date.parse(iso);
  return Number.isNaN(t) ? '—' : DATE_TIME.format(t);
}

/**
 * A day picked in the panel (`YYYY-MM-DD`, Istanbul) as an exact instant. Türkiye has been UTC+3 all year
 * since 2016 (K-031), so the offset is fixed. `end` gives the start of the NEXT day (exclusive bound).
 */
export function istanbulDayBound(day: string | null | undefined, edge: 'start' | 'end'): string | undefined {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return undefined;
  const t = Date.parse(`${day}T00:00:00+03:00`);
  if (Number.isNaN(t)) return undefined;
  return new Date(edge === 'start' ? t : t + 24 * 3600 * 1000).toISOString();
}

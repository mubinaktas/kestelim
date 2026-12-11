/**
 * Pure rules for district events (CLAUDE.md §6.7, docs/KARARLAR.md K-083). No I/O here, so
 * they are unit-tested without a database.
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** An event without an end time is treated as lasting this long (listing, "ongoing" state). */
export const DEFAULT_EVENT_DURATION_MS = 3 * HOUR;
/** Longest single event (a festival week); longer runs are entered as separate events. */
export const MAX_EVENT_DURATION_MS = 31 * DAY;
/** Reminder choices offered to citizens ("1 saat önce", "3 saat önce", "1 gün önce"). */
export const REMINDER_MINUTES = [60, 180, 1440] as const;

/**
 * Rough Bursa province box. Kestel events are in Kestel, but a district trip or a concert in the
 * city centre may be announced too; the box only catches swapped or mistyped coordinates.
 */
export const BURSA_BOUNDS = { minLat: 39.5, maxLat: 40.8, minLng: 28.0, maxLng: 30.1 } as const;

export type EventPublicStatus = 'UPCOMING' | 'ONGOING' | 'ENDED' | 'CANCELLED';

export interface EventTimes {
  startsAt: Date;
  endsAt: Date | null;
}

export function effectiveEnd(e: EventTimes): Date {
  return e.endsAt ?? new Date(e.startsAt.getTime() + DEFAULT_EVENT_DURATION_MS);
}

export function eventStatus(e: EventTimes & { cancelledAt: Date | null }, now: Date): EventPublicStatus {
  if (e.cancelledAt) return 'CANCELLED';
  if (now < e.startsAt) return 'UPCOMING';
  return now < effectiveEnd(e) ? 'ONGOING' : 'ENDED';
}

/**
 * Field names that are wrong, empty when fine. New events may not start more than a day in the
 * past (a mistyped year is caught by the two-year limit); edits of past events keep their date.
 */
export function eventTimeErrors(e: EventTimes, now: Date, opts: { isNew: boolean }): string[] {
  const errors: string[] = [];
  if (opts.isNew && e.startsAt.getTime() < now.getTime() - DAY) errors.push('startsAt');
  if (e.startsAt.getTime() > now.getTime() + 2 * 365 * DAY) errors.push('startsAt');
  if (e.endsAt) {
    const length = e.endsAt.getTime() - e.startsAt.getTime();
    if (length <= 0 || length > MAX_EVENT_DURATION_MS) errors.push('endsAt');
  }
  return [...new Set(errors)];
}

/** Both coordinates or neither, inside the Bursa box. */
export function geoErrors(lat: number | null, lng: number | null): string[] {
  if (lat === null && lng === null) return [];
  if (lat === null || lng === null) return ['lat', 'lng'];
  const b = BURSA_BOUNDS;
  const errors: string[] = [];
  if (lat < b.minLat || lat > b.maxLat) errors.push('lat');
  if (lng < b.minLng || lng > b.maxLng) errors.push('lng');
  return errors;
}

/**
 * When a reminder fires. `null` = too late: the moment has passed (or is under a minute away)
 * and the event has not started, so the citizen should pick a shorter lead time.
 */
export function reminderAt(startsAt: Date, minutesBefore: number, now: Date): Date | null {
  const at = new Date(startsAt.getTime() - minutesBefore * MINUTE);
  return at.getTime() - now.getTime() < MINUTE ? null : at;
}

/**
 * After the organiser moves an event: the new moment for an unsent reminder. If the lead time no
 * longer fits, it fires on the next run (as long as the event is still ahead).
 */
export function rescheduledReminderAt(startsAt: Date, minutesBefore: number, now: Date): Date | null {
  if (startsAt <= now) return null;
  const at = new Date(startsAt.getTime() - minutesBefore * MINUTE);
  return at > now ? at : now;
}

const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** RFC 5545 line folding: at most 75 octets per line, continuation lines start with a space. */
export function foldIcsLine(line: string): string[] {
  const out: string[] = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const size = Buffer.byteLength(ch, 'utf8');
    const limit = out.length === 0 ? 75 : 74;
    if (bytes + size > limit) {
      out.push(out.length === 0 ? current : ` ${current}`);
      current = '';
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  out.push(out.length === 0 ? current : ` ${current}`);
  return out;
}

export interface IcsEvent extends EventTimes {
  id: string;
  title: string;
  description: string;
  venueName: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  cancelledAt: Date | null;
}

/** "Takvime ekle" file. A cancelled event is published with STATUS:CANCELLED. */
export function eventToIcs(e: IcsEvent, now: Date): string {
  const location = [e.venueName, e.address].filter(Boolean).join(', ');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KESTELIM//Etkinlik//TR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:event-${e.id}@kestelim`,
    `DTSTAMP:${fmt(now)}`,
    `DTSTART:${fmt(e.startsAt)}`,
    `DTEND:${fmt(effectiveEnd(e))}`,
    `SUMMARY:${esc(e.title)}`,
    `DESCRIPTION:${esc(e.description)}`,
    `LOCATION:${esc(location)}`,
    ...(e.lat !== null && e.lng !== null ? [`GEO:${e.lat};${e.lng}`] : []),
    `STATUS:${e.cancelledAt ? 'CANCELLED' : 'CONFIRMED'}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.flatMap(foldIcsLine).join('\r\n')}\r\n`;
}

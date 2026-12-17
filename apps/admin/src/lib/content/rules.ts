/**
 * Checks for the content screens (K-140). They mirror the API's rules (`content-rules.ts`) so a staff member sees
 * the Turkish problem before sending; the API still decides.
 */
import { istanbulToIso, todayIstanbul } from '../pharmacy/shifts.ts';

export type Problem =
  | 'SOURCE_REQUIRED'
  | 'SOURCE_DATE_INVALID'
  | 'SOURCE_DATE_FUTURE'
  | 'CLOCK_INVALID'
  | 'CLOSES_BEFORE_OPENS'
  | 'DATE_INVALID'
  | 'RANGE_INVALID'
  | 'TITLE_REQUIRED'
  | 'TEXT_REQUIRED'
  | 'NAME_REQUIRED'
  | 'NUMBER_INVALID'
  | 'MOVED_ADDRESS_REQUIRED'
  | 'TIME_CHANGE_REQUIRED'
  | 'PHOTO_REQUIRED'
  | 'PHOTOGRAPHER_REQUIRED'
  | 'LICENSE_NOTE_REQUIRED'
  | 'SOURCE_URL_REQUIRED'
  | 'COORD_INVALID';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^\d{2}:\d{2}$/;

export function isDay(v: string): boolean {
  return DAY.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
}

/** `HH:mm` → minutes since midnight; `24:00` is the end of the day (markets). Null when malformed. */
export function clockMinutes(v: string): number | null {
  if (!CLOCK.test(v)) return null;
  const h = Number(v.slice(0, 2));
  const m = Number(v.slice(3, 5));
  if (m > 59 || h > 24 || (h === 24 && m !== 0)) return null;
  return h * 60 + m;
}

/** Every fact we publish needs a source and the day somebody checked it (CLAUDE.md §0.2); never a future day. */
export function checkSource(source: string, checkedOn: string, today: string = todayIstanbul()): Problem | null {
  if (source.trim().length < 3) return 'SOURCE_REQUIRED';
  if (!isDay(checkedOn)) return 'SOURCE_DATE_INVALID';
  if (checkedOn > today) return 'SOURCE_DATE_FUTURE';
  return null;
}

export function checkMarketRule(r: { opensAt: string; closesAt: string; activeFrom: string; activeTo: string }): Problem | null {
  const a = clockMinutes(r.opensAt);
  const b = clockMinutes(r.closesAt);
  if (a === null || b === null || a === 24 * 60) return 'CLOCK_INVALID';
  if (b <= a) return 'CLOSES_BEFORE_OPENS';
  if (!isDay(r.activeFrom) || (r.activeTo && !isDay(r.activeTo))) return 'DATE_INVALID';
  if (r.activeTo && r.activeTo < r.activeFrom) return 'RANGE_INVALID';
  return null;
}

export type ExceptionDraft = { date: string; type: string; note: string; movedAddress: string; newOpensAt: string; newClosesAt: string };

export function checkMarketException(x: ExceptionDraft): Problem | null {
  if (!isDay(x.date)) return 'DATE_INVALID';
  if (x.note.trim().length < 3) return 'TEXT_REQUIRED';
  if (x.type === 'MOVED' && !x.movedAddress.trim()) return 'MOVED_ADDRESS_REQUIRED';
  if (x.type === 'TIME_CHANGED') {
    const a = clockMinutes(x.newOpensAt);
    const b = clockMinutes(x.newClosesAt);
    if (a === null || b === null) return 'TIME_CHANGE_REQUIRED';
    if (b <= a) return 'CLOSES_BEFORE_OPENS';
  }
  return null;
}

/** Announcement window typed as Istanbul wall-clock; end empty = open-ended. Returns ISO strings or a problem. */
export function announcementWindow(startDate: string, startTime: string, endDate: string, endTime: string): { startsAt: string; endsAt: string | null } | { problem: Problem } {
  const startsAt = istanbulToIso(startDate, startTime);
  if (!startsAt) return { problem: 'DATE_INVALID' };
  if (!endDate && !endTime) return { startsAt, endsAt: null };
  const endsAt = istanbulToIso(endDate, endTime || '23:59');
  if (!endsAt) return { problem: 'DATE_INVALID' };
  if (Date.parse(endsAt) <= Date.parse(startsAt)) return { problem: 'RANGE_INVALID' };
  return { startsAt, endsAt };
}

const NEEDS_NOTE = new Set(['MUNICIPALITY_PERMISSION', 'CONTEST_CONSENT']);
const NEEDS_LINK = new Set(['CC0', 'CC_BY', 'CC_BY_SA']);

/** Photo rights (CLAUDE.md §7): photographer + licence always; permission record or original link by licence. */
export function checkPhotoRights(r: { photographer: string; license: string; licenseNote: string; sourceUrl: string }): Problem | null {
  if (r.photographer.trim().length < 2) return 'PHOTOGRAPHER_REQUIRED';
  if (NEEDS_NOTE.has(r.license) && !r.licenseNote.trim()) return 'LICENSE_NOTE_REQUIRED';
  if (NEEDS_LINK.has(r.license) && !r.sourceUrl.trim()) return 'SOURCE_URL_REQUIRED';
  return null;
}

/** Phone / short number like the API: digits, spaces, dashes, parentheses, plus; 3-20 characters. */
export function isPhone(v: string): boolean {
  return /^[0-9 ()+-]{3,20}$/.test(v.trim());
}

export const WEEKDAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'] as const;

/** `yyyy-mm-dd` → `dd.mm.yyyy`. */
export function dayLabel(day: string | null | undefined): string {
  return day && DAY.test(day) ? `${day.slice(8, 10)}.${day.slice(5, 7)}.${day.slice(0, 4)}` : '—';
}

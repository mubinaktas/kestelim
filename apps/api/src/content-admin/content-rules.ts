// Pure validation rules for panel content (CLAUDE.md §6.6, §6.7, §7; docs/KARARLAR.md K-080).
// Everything here is side-effect free so it can be unit-tested without a database.

import { addDays, isValidDate, MINUTES_PER_DAY } from '../markets/market-day';

export type MarketExceptionType = 'CANCELLED' | 'MOVED' | 'TIME_CHANGED';
export type PhotoLicense = 'OWN_WORK' | 'MUNICIPALITY_PERMISSION' | 'CONTEST_CONSENT' | 'CC0' | 'CC_BY' | 'CC_BY_SA';

/** A rule violation: the code goes to the client, `fields` names what to fix. */
export class ContentRuleError extends Error {
  constructor(
    public readonly code: 'VALIDATION_FAILED' | 'DATE_RANGE_INVALID',
    public readonly fields: string[],
  ) {
    super(`${code}: ${fields.join(', ')}`);
  }
}

const fail = (...fields: string[]): never => {
  throw new ContentRuleError('VALIDATION_FAILED', fields);
};

/** "08:00" → 480; "24:00" is allowed as a closing time (end of day). */
export function parseClock(value: string, field: string): number {
  const m = /^([01]\d|2[0-4]):([0-5]\d)$/.exec(value);
  if (!m) return fail(field);
  const minute = Number(m[1]) * 60 + Number(m[2]);
  if (minute > MINUTES_PER_DAY) return fail(field);
  return minute;
}

export function formatClock(minute: number): string {
  return `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
}

export interface ScheduleRuleInput {
  weekday: number;
  opensAt: string;
  closesAt: string;
  activeFrom: string;
  activeTo: string | null;
}

export interface ScheduleRule {
  weekday: number;
  opensAtMinute: number;
  closesAtMinute: number;
  activeFrom: string;
  activeTo: string | null;
}

/** Weekly market rule: 0 = Monday … 6 = Sunday, opening before closing, valid date range. */
export function checkScheduleRule(input: ScheduleRuleInput): ScheduleRule {
  if (!Number.isInteger(input.weekday) || input.weekday < 0 || input.weekday > 6) fail('weekday');
  const opensAtMinute = parseClock(input.opensAt, 'opensAt');
  const closesAtMinute = parseClock(input.closesAt, 'closesAt');
  if (opensAtMinute >= closesAtMinute) fail('opensAt', 'closesAt');
  if (!isValidDate(input.activeFrom)) fail('activeFrom');
  if (input.activeTo !== null) {
    if (!isValidDate(input.activeTo)) fail('activeTo');
    if (input.activeTo < input.activeFrom) throw new ContentRuleError('DATE_RANGE_INVALID', ['activeFrom', 'activeTo']);
  }
  return { weekday: input.weekday, opensAtMinute, closesAtMinute, activeFrom: input.activeFrom, activeTo: input.activeTo };
}

export interface ExceptionInput {
  date: string;
  type: MarketExceptionType;
  note: string;
  movedAddress?: string | null;
  movedLat?: number | null;
  movedLng?: number | null;
  newOpensAt?: string | null;
  newClosesAt?: string | null;
}

export interface ExceptionRecord {
  date: string;
  type: MarketExceptionType;
  note: string;
  movedAddress: string | null;
  movedLat: number | null;
  movedLng: number | null;
  newOpensAtMinute: number | null;
  newClosesAtMinute: number | null;
}

/** Exceptions may be corrected a little after the fact, but a wrong year is a typo. */
export const EXCEPTION_PAST_DAYS = 31;
export const EXCEPTION_FUTURE_DAYS = 366;

/**
 * Cancellation / move / time change of one market day. Each type carries exactly the fields it
 * needs: a move needs the new address, a time change both new times; nothing extra is stored, so
 * the citizen never sees a stale "moved to" next to a cancellation.
 */
export function checkException(input: ExceptionInput, today: string): ExceptionRecord {
  if (!isValidDate(input.date)) fail('date');
  if (input.date < addDays(today, -EXCEPTION_PAST_DAYS) || input.date > addDays(today, EXCEPTION_FUTURE_DAYS)) {
    throw new ContentRuleError('DATE_RANGE_INVALID', ['date']);
  }
  const note = input.note.trim();
  if (note.length < 3) fail('note');
  const base: ExceptionRecord = {
    date: input.date,
    type: input.type,
    note,
    movedAddress: null,
    movedLat: null,
    movedLng: null,
    newOpensAtMinute: null,
    newClosesAtMinute: null,
  };
  switch (input.type) {
    case 'CANCELLED':
      return base;
    case 'MOVED': {
      const address = input.movedAddress?.trim();
      if (!address) fail('movedAddress');
      if ((input.movedLat == null) !== (input.movedLng == null)) fail('movedLat', 'movedLng');
      return { ...base, movedAddress: address!, movedLat: input.movedLat ?? null, movedLng: input.movedLng ?? null };
    }
    case 'TIME_CHANGED': {
      if (!input.newOpensAt) fail('newOpensAt');
      if (!input.newClosesAt) fail('newClosesAt');
      const opens = parseClock(input.newOpensAt!, 'newOpensAt');
      const closes = parseClock(input.newClosesAt!, 'newClosesAt');
      if (opens >= closes) fail('newOpensAt', 'newClosesAt');
      return { ...base, newOpensAtMinute: opens, newClosesAtMinute: closes };
    }
    default:
      return fail('type');
  }
}

/** Announcements: end after start; a whole year is the longest run (typos such as 2062). */
export const ANNOUNCEMENT_MAX_DAYS = 366;

export function checkPublishWindow(start: Date, end: Date | null): void {
  if (end === null) return;
  if (end.getTime() <= start.getTime()) throw new ContentRuleError('DATE_RANGE_INVALID', ['publishStartAt', 'publishEndAt']);
  if (end.getTime() - start.getTime() > ANNOUNCEMENT_MAX_DAYS * 86_400_000) {
    throw new ContentRuleError('DATE_RANGE_INVALID', ['publishEndAt']);
  }
}

/**
 * Where a published fact came from (CLAUDE.md §0.2): a source text and the day it was checked.
 * The check date cannot be in the future.
 */
export function checkSourceDate(checkedOn: string, today: string, field = 'sourceCheckedOn'): string {
  if (!isValidDate(checkedOn)) fail(field);
  if (checkedOn > today) fail(field);
  return checkedOn;
}

/**
 * Photo rights (CLAUDE.md §7): a permission-based license must say where the permission is
 * recorded (licenseNote: e.g. "Belediye yazısı 2026/123"); an open license must link the original.
 */
export function checkPhotoRights(license: PhotoLicense, licenseNote: string | null, sourceUrl: string | null): void {
  const needsNote = license === 'MUNICIPALITY_PERMISSION' || license === 'CONTEST_CONSENT';
  const needsUrl = license === 'CC0' || license === 'CC_BY' || license === 'CC_BY_SA';
  if (needsNote && !licenseNote?.trim()) fail('licenseNote');
  if (needsUrl && !sourceUrl?.trim()) fail('sourceUrl');
  if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) fail('sourceUrl');
}

/** Both coordinates or neither. */
export function checkCoordinates(lat: number | null | undefined, lng: number | null | undefined): void {
  if ((lat == null) !== (lng == null)) fail('lat', 'lng');
}

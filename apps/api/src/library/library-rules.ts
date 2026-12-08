import { LocalDate } from '../appointments/local-time';

export interface LibraryRulesConfig {
  openMinute: number;
  closeMinute: number;
  slotGranularityMin: number;
  maxBlockMinutes: number;
  maxMinutesPerDay: number;
  bookAheadDays: number;
  checkinEarlyMinutes: number;
  checkinGraceMinutes: number;
  noShowLimit: number;
  noShowWindowDays: number;
  noShowBlockDays: number;
  examPeriods: ExamPeriod[];
}

export interface ExamPeriod {
  from: LocalDate;
  to: LocalDate;
  maxMinutesPerDay?: number;
  maxBlockMinutes?: number;
}

/**
 * Defaults (docs/KARARLAR.md K-023, K-033): opening hours 09:00–24:00 and the QR window
 * −5/+15 min come from the library's published rules; per-person limits are assumptions
 * (TODO(VERİ)) until the library confirms them. A library without a library_rules row uses these.
 */
export const DEFAULT_LIBRARY_RULES: LibraryRulesConfig = {
  openMinute: 9 * 60,
  closeMinute: 24 * 60,
  slotGranularityMin: 30,
  maxBlockMinutes: 180,
  maxMinutesPerDay: 360,
  bookAheadDays: 1,
  checkinEarlyMinutes: 5,
  checkinGraceMinutes: 15,
  noShowLimit: 3,
  noShowWindowDays: 30,
  noShowBlockDays: 7,
  examPeriods: [],
};

export function parseExamPeriods(raw: unknown): ExamPeriod[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (p): p is ExamPeriod =>
      !!p && typeof p === 'object' && typeof (p as ExamPeriod).from === 'string' && typeof (p as ExamPeriod).to === 'string',
  );
}

/** Limits for one local day, with exam-period overrides applied. */
export function limitsFor(rules: LibraryRulesConfig, date: LocalDate): { maxMinutesPerDay: number; maxBlockMinutes: number } {
  const exam = rules.examPeriods.find((p) => p.from <= date && date <= p.to);
  return {
    maxMinutesPerDay: exam?.maxMinutesPerDay ?? rules.maxMinutesPerDay,
    maxBlockMinutes: exam?.maxBlockMinutes ?? rules.maxBlockMinutes,
  };
}

export type WindowProblem = 'NOT_ALIGNED' | 'OUTSIDE_HOURS' | 'TOO_LONG';

/** Checks a requested [startMinute, endMinute) window on a local day against the rules. */
export function checkWindow(rules: LibraryRulesConfig, date: LocalDate, startMinute: number, endMinute: number): WindowProblem | null {
  const g = rules.slotGranularityMin;
  if (startMinute % g !== 0 || endMinute % g !== 0 || endMinute <= startMinute) return 'NOT_ALIGNED';
  if (startMinute < rules.openMinute || endMinute > rules.closeMinute) return 'OUTSIDE_HOURS';
  if (endMinute - startMinute > limitsFor(rules, date).maxBlockMinutes) return 'TOO_LONG';
  return null;
}

export function libraryQrPayload(id: string, code: string): string {
  return `KESTELIM:LIB:1:${id}:${code}`;
}

export function parseLibraryQr(payload: string): { reservationId: string; code: string } | null {
  const m = /^KESTELIM:LIB:1:([0-9a-f-]{36}):([A-Z0-9]{6})$/.exec(payload.trim());
  return m ? { reservationId: m[1], code: m[2] } : null;
}

/** Event registrations have their own QR prefix so a desk QR can never check someone into an event. */
export function libraryEventQrPayload(id: string, code: string): string {
  return `KESTELIM:LEV:1:${id}:${code}`;
}

export function parseLibraryEventQr(payload: string): { registrationId: string; code: string } | null {
  const m = /^KESTELIM:LEV:1:([0-9a-f-]{36}):([A-Z0-9]{6})$/.exec(payload.trim());
  return m ? { registrationId: m[1], code: m[2] } : null;
}

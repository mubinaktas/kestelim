/**
 * Helpers for the appointment management screens (K-031, K-075): weekly slot templates, per-service booking rules,
 * required documents and unit closures. Rules mirror apps/api (admin-catalog.service.ts `replaceTemplates`,
 * booking-rules.ts `LIMITS`, admin-appointments.dto.ts) so a wrong value is caught before it reaches the API.
 */
import { istanbulToIso } from '../pharmacy/shifts.ts';

/** Weekday as the API stores it: 0 = Monday … 6 = Sunday. */
export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

/** Template as typed on the panel (times as `HH:mm`, Istanbul wall clock). */
export type TemplateRow = {
  weekday: number;
  start: string;
  end: string;
  slotMinutes: number;
  capacity: number;
  activeFrom: string;
  activeTo: string;
};

/** Template as the API takes and returns it (minutes after local midnight). */
export type TemplateDto = {
  weekday: number;
  startMinute: number;
  endMinute: number;
  slotMinutes: number;
  capacity: number;
  activeFrom: string;
  activeTo?: string | null;
};

export type TemplateProblem = 'WEEKDAY' | 'TIME' | 'END_BEFORE_START' | 'SLOT_LENGTH' | 'SLOT_TOO_LONG' | 'CAPACITY' | 'ACTIVE_FROM' | 'ACTIVE_TO';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** `08:30` → 510; `24:00` → 1440 (end of day); anything else → null. */
export function hhmmToMinutes(text: string): number | null {
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(text.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (min > 59 || h > 24 || (h === 24 && min !== 0)) return null;
  return h * 60 + min;
}

export function minutesToHhmm(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Stored (ISO date-time or date) → `YYYY-MM-DD`. */
const dayOf = (v: string | null | undefined) => (v ? String(v).slice(0, 10) : '');

export function toRow(t: TemplateDto): TemplateRow {
  return {
    weekday: t.weekday,
    start: minutesToHhmm(t.startMinute),
    end: minutesToHhmm(t.endMinute),
    slotMinutes: t.slotMinutes,
    capacity: t.capacity,
    activeFrom: dayOf(t.activeFrom),
    activeTo: dayOf(t.activeTo),
  };
}

/** Problems of one row, in the order a person would fix them. Empty = the API will accept it. */
export function templateProblems(r: TemplateRow): TemplateProblem[] {
  const out: TemplateProblem[] = [];
  if (!Number.isInteger(r.weekday) || r.weekday < 0 || r.weekday > 6) out.push('WEEKDAY');
  const s = hhmmToMinutes(r.start);
  const e = hhmmToMinutes(r.end);
  if (s === null || e === null || s > 1439) out.push('TIME');
  else if (e <= s) out.push('END_BEFORE_START');
  if (!Number.isInteger(r.slotMinutes) || r.slotMinutes < 5 || r.slotMinutes > 480) out.push('SLOT_LENGTH');
  else if (s !== null && e !== null && e > s && r.slotMinutes > e - s) out.push('SLOT_TOO_LONG');
  if (!Number.isInteger(r.capacity) || r.capacity < 1 || r.capacity > 500) out.push('CAPACITY');
  if (!DATE.test(r.activeFrom)) out.push('ACTIVE_FROM');
  if (r.activeTo && (!DATE.test(r.activeTo) || r.activeTo < r.activeFrom)) out.push('ACTIVE_TO');
  return out;
}

/** Row → API body; call only when `templateProblems(r)` is empty. */
export function toDto(r: TemplateRow): TemplateDto {
  const dto: TemplateDto = {
    weekday: r.weekday,
    startMinute: hhmmToMinutes(r.start)!,
    endMinute: hhmmToMinutes(r.end)!,
    slotMinutes: r.slotMinutes,
    capacity: r.capacity,
    activeFrom: r.activeFrom,
  };
  if (r.activeTo) dto.activeTo = r.activeTo;
  return dto;
}

/** Slots one row opens on each matching day; a last slot that would run past the end is not created (API rule). */
export function slotsPerDay(r: TemplateRow): number {
  const s = hhmmToMinutes(r.start);
  const e = hhmmToMinutes(r.end);
  if (s === null || e === null || e <= s || !(r.slotMinutes > 0)) return 0;
  return Math.floor((e - s) / r.slotMinutes);
}

/** Minutes left unused at the end of a row (e.g. 08:30–12:00 in 20 min → 10 min). Shown so the gap is a choice, not a surprise. */
export function unusedMinutes(r: TemplateRow): number {
  const s = hhmmToMinutes(r.start);
  const e = hhmmToMinutes(r.end);
  if (s === null || e === null || e <= s || !(r.slotMinutes > 0)) return 0;
  return (e - s) % r.slotMinutes;
}

/**
 * Index pairs of rows on the same weekday whose hours and validity dates overlap. Not an API error (it keeps the
 * first slot per start time), but two rows covering the same hours are almost always a typo.
 */
export function overlappingRows(rows: readonly TemplateRow[]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      const a = rows[i];
      const b = rows[j];
      if (a.weekday !== b.weekday) continue;
      const as = hhmmToMinutes(a.start);
      const ae = hhmmToMinutes(a.end);
      const bs = hhmmToMinutes(b.start);
      const be = hhmmToMinutes(b.end);
      if (as === null || ae === null || bs === null || be === null) continue;
      if (!(as < be && bs < ae)) continue;
      const aTo = a.activeTo || '9999-12-31';
      const bTo = b.activeTo || '9999-12-31';
      if (a.activeFrom <= bTo && b.activeFrom <= aTo) out.push([i, j]);
    }
  }
  return out;
}

/** Rows sorted for display and saving: weekday, then start time. */
export function sortRows(rows: readonly TemplateRow[]): TemplateRow[] {
  return [...rows].sort((a, b) => a.weekday - b.weekday || (hhmmToMinutes(a.start) ?? 0) - (hhmmToMinutes(b.start) ?? 0));
}

// ───────────── booking rules (K-031) ─────────────

export const RULE_KEYS = [
  'maxActivePerService',
  'maxActiveTotal',
  'maxPerDay',
  'cancelMinMinutes',
  'bookAheadDays',
  'minLeadMinutes',
  'noShowLimit',
  'noShowWindowDays',
  'noShowBlockDays',
] as const;
export type RuleKey = (typeof RULE_KEYS)[number];

/** Same defaults and limits as apps/api/src/appointments/booking-rules.ts. */
export const RULE_DEFAULTS: Record<RuleKey, number> = {
  maxActivePerService: 1,
  maxActiveTotal: 3,
  maxPerDay: 2,
  cancelMinMinutes: 120,
  bookAheadDays: 30,
  minLeadMinutes: 15,
  noShowLimit: 2,
  noShowWindowDays: 90,
  noShowBlockDays: 30,
};

export const RULE_LIMITS: Record<RuleKey, [number, number]> = {
  maxActivePerService: [1, 10],
  maxActiveTotal: [1, 20],
  maxPerDay: [1, 10],
  cancelMinMinutes: [0, 7 * 24 * 60],
  bookAheadDays: [1, 180],
  minLeadMinutes: [0, 7 * 24 * 60],
  noShowLimit: [1, 20],
  noShowWindowDays: [1, 365],
  noShowBlockDays: [0, 365],
};

/**
 * Form values → `bookingRules` body. An empty field means "use the default" and is left out, so a later change
 * of the default (after the municipality confirms it) reaches every service that never overrode it.
 */
export function parseRules(values: Partial<Record<RuleKey, string>>): { rules: Partial<Record<RuleKey, number>>; invalid: RuleKey[] } {
  const rules: Partial<Record<RuleKey, number>> = {};
  const invalid: RuleKey[] = [];
  for (const key of RULE_KEYS) {
    const raw = (values[key] ?? '').trim();
    if (!raw) continue;
    const n = Number(raw);
    const [min, max] = RULE_LIMITS[key];
    if (!/^\d+$/.test(raw) || n < min || n > max) invalid.push(key);
    else rules[key] = n;
  }
  return { rules, invalid };
}

/** Stored rules → form values (only keys the service overrides; others show the default as placeholder). */
export function rulesToForm(stored: unknown): Partial<Record<RuleKey, string>> {
  const out: Partial<Record<RuleKey, string>> = {};
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return out;
  for (const key of RULE_KEYS) {
    const v = (stored as Record<string, unknown>)[key];
    if (typeof v === 'number' && Number.isInteger(v)) out[key] = String(v);
  }
  return out;
}

// ───────────── documents ─────────────

export const MAX_DOCUMENTS = 30;
export const MAX_DOCUMENT_LENGTH = 200;

/** One document per line; blank lines and repeats dropped. `tooMany` / `tooLong` mirror the API limits. */
export function parseDocuments(text: string): { documents: string[]; tooMany: boolean; tooLong: boolean } {
  const seen = new Set<string>();
  const documents: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const v = line.trim().replace(/^[-•*]\s*/, '');
    if (!v || seen.has(v.toLocaleLowerCase('tr'))) continue;
    seen.add(v.toLocaleLowerCase('tr'));
    documents.push(v);
  }
  return { documents, tooMany: documents.length > MAX_DOCUMENTS, tooLong: documents.some((d) => d.length > MAX_DOCUMENT_LENGTH) };
}

// ───────────── closures (slot exceptions) ─────────────

export type ClosureProblem = 'INCOMPLETE' | 'END_BEFORE_START' | 'REASON';

/**
 * Closure form → API body. Times are Istanbul wall clock; an empty start time means the start of the day and an
 * empty end time the end of the end day (a "whole day" closure is the common case: holiday, staff training).
 */
export function closureRange(
  input: { fromDate: string; fromTime: string; toDate: string; toTime: string; reason: string },
): { startsAt: string; endsAt: string; reason: string } | { problem: ClosureProblem } {
  const startsAt = istanbulToIso(input.fromDate, input.fromTime.trim() || '00:00');
  const toDate = input.toDate || input.fromDate;
  let endsAt: string | null;
  if (input.toTime.trim()) endsAt = istanbulToIso(toDate, input.toTime.trim());
  else {
    const dayStart = istanbulToIso(toDate, '00:00');
    endsAt = dayStart ? new Date(Date.parse(dayStart) + 86400000).toISOString() : null;
  }
  if (!startsAt || !endsAt) return { problem: 'INCOMPLETE' };
  if (Date.parse(endsAt) <= Date.parse(startsAt)) return { problem: 'END_BEFORE_START' };
  const reason = input.reason.trim();
  if (reason.length < 3 || reason.length > 300) return { problem: 'REASON' };
  return { startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString(), reason };
}

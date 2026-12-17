/**
 * Library staff helpers (K-033, K-078). QR content is `KESTELIM:LIB:1:<reservationId>:<code>`; the API checks in
 * by QR only, so a code read out by the visitor is matched against today's list and turned into that payload.
 * Rule limits mirror apps/api library.dto.ts LibraryRulesDto and library-admin.service.ts putRules.
 */
import { hhmmToMinutes } from '../appointments/manage.ts';

export type LibraryReservation = {
  id: string;
  status: 'BOOKED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED' | 'RELEASED_NO_SHOW';
  code: string;
  startsAt: string;
  endsAt: string;
  resource: { name: string; zone: string | null };
  citizen: { fullName: string | null };
  checkedInAt: string | null;
};

const PREFIX = 'KESTELIM:LIB:';

export function libraryCheckIn(input: string, rows: readonly LibraryReservation[]): { qrPayload: string } | { error: 'EMPTY' | 'NO_MATCH' | 'APPOINTMENT_QR' } {
  const v = input.trim();
  if (!v) return { error: 'EMPTY' };
  if (v.toUpperCase().startsWith(PREFIX)) return { qrPayload: v };
  if (v.toUpperCase().startsWith('KESTELIM:APPT:')) return { error: 'APPOINTMENT_QR' };
  const code = v.replace(/[\s-]/g, '').toUpperCase();
  const hit = rows.find((r) => r.status === 'BOOKED' && r.code.toUpperCase() === code);
  return hit ? { qrPayload: `KESTELIM:LIB:1:${hit.id}:${hit.code}` } : { error: 'NO_MATCH' };
}

export function daySummary(rows: readonly LibraryReservation[]) {
  const count = (s: LibraryReservation['status']) => rows.filter((r) => r.status === s).length;
  return {
    total: rows.length,
    waiting: count('BOOKED'),
    inside: count('CHECKED_IN'),
    done: count('COMPLETED'),
    released: count('RELEASED_NO_SHOW'),
    cancelled: count('CANCELLED'),
  };
}

/** "Masa" 1–20 → ["Masa 1", …, "Masa 20"] (zero-padded when the range crosses a digit count, so they sort). */
export function bulkNames(prefix: string, from: number, to: number): string[] | null {
  const p = prefix.trim();
  if (!p || !Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from || to - from >= 200) return null;
  const width = String(to).length;
  const pad = String(from).length !== width;
  return Array.from({ length: to - from + 1 }, (_, i) => `${p} ${pad ? String(from + i).padStart(width, '0') : from + i}`.slice(0, 80));
}

export type LibraryRules = {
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
  examPeriods: Array<{ from: string; to: string; maxMinutesPerDay?: number; maxBlockMinutes?: number }>;
};

export const RULE_NUMBERS = ['maxBlockMinutes', 'maxMinutesPerDay', 'bookAheadDays', 'checkinEarlyMinutes', 'checkinGraceMinutes', 'noShowLimit', 'noShowWindowDays', 'noShowBlockDays'] as const;
export type RuleNumber = (typeof RULE_NUMBERS)[number];
export const RULE_RANGE: Record<RuleNumber, [number, number]> = {
  maxBlockMinutes: [15, 1440],
  maxMinutesPerDay: [15, 1440],
  bookAheadDays: [0, 14],
  checkinEarlyMinutes: [0, 60],
  checkinGraceMinutes: [1, 120],
  noShowLimit: [1, 50],
  noShowWindowDays: [1, 365],
  noShowBlockDays: [0, 365],
};

export type RulesProblem = 'HOURS' | 'GRANULARITY' | 'BLOCK_TOO_SHORT' | RuleNumber | 'EXAM';

/** Form values → API body, or the problems found (all of them, so the form can mark every field). */
export function parseRules(v: Record<string, string>, exams: Array<{ from: string; to: string; maxMinutesPerDay: string; maxBlockMinutes: string }>): { rules: LibraryRules } | { problems: RulesProblem[] } {
  const problems: RulesProblem[] = [];
  const open = hhmmToMinutes(v.open ?? '');
  const close = hhmmToMinutes(v.close ?? '');
  if (open === null || close === null || open > 1439 || close < 1 || open >= close) problems.push('HOURS');
  const gran = Number(v.slotGranularityMin);
  if (![15, 30, 60].includes(gran)) problems.push('GRANULARITY');
  const nums = {} as Record<RuleNumber, number>;
  for (const k of RULE_NUMBERS) {
    const raw = (v[k] ?? '').trim();
    const n = Number(raw);
    const [min, max] = RULE_RANGE[k];
    if (!/^\d+$/.test(raw) || n < min || n > max) problems.push(k);
    nums[k] = n;
  }
  if (!problems.includes('maxBlockMinutes') && [15, 30, 60].includes(gran) && nums.maxBlockMinutes < gran) problems.push('BLOCK_TOO_SHORT');
  const examPeriods: LibraryRules['examPeriods'] = [];
  for (const e of exams) {
    if (!e.from && !e.to && !e.maxMinutesPerDay && !e.maxBlockMinutes) continue;
    const day = /^\d{4}-\d{2}-\d{2}$/;
    const opt = (s: string) => (s.trim() ? Number(s) : undefined);
    const a = opt(e.maxMinutesPerDay);
    const b = opt(e.maxBlockMinutes);
    const okNum = (n: number | undefined) => n === undefined || (Number.isInteger(n) && n >= 30 && n <= 1440);
    if (!day.test(e.from) || !day.test(e.to) || e.to < e.from || !okNum(a) || !okNum(b)) {
      if (!problems.includes('EXAM')) problems.push('EXAM');
      continue;
    }
    examPeriods.push({ from: e.from, to: e.to, ...(a !== undefined ? { maxMinutesPerDay: a } : {}), ...(b !== undefined ? { maxBlockMinutes: b } : {}) });
  }
  if (examPeriods.length > 20 && !problems.includes('EXAM')) problems.push('EXAM');
  if (problems.length) return { problems };
  return { rules: { openMinute: open!, closeMinute: close!, slotGranularityMin: gran, ...nums, examPeriods } };
}

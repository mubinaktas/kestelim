import { addDays, weekdayOf } from '../markets/market-day';

/**
 * Pure calendar rules for waste collection / street cleaning (CLAUDE.md §6.7, K-085).
 * Dates are Istanbul days `YYYY-MM-DD`; weekday 0 = Monday … 6 = Sunday (same as markets).
 */

export interface WasteRule {
  id: string;
  type: string;
  weekday: number;
  timeNote: string | null;
  note: string | null;
  activeFrom: string;
  activeTo: string | null;
}

export interface WasteExceptionRule {
  id: string;
  /** null = every type in the neighborhood. */
  type: string | null;
  date: string;
  kind: 'CANCELLED' | 'MOVED';
  movedTo: string | null;
  reason: string;
}

export type WasteStatus = 'SCHEDULED' | 'CANCELLED' | 'MOVED_AWAY' | 'MOVED_HERE';

export interface WasteItem {
  type: string;
  timeNote: string | null;
  note: string | null;
  status: WasteStatus;
  reason: string | null;
  /** MOVED_AWAY: the day it moved to. MOVED_HERE: the day it was moved from. */
  otherDate: string | null;
}

export interface WasteDay {
  date: string;
  items: WasteItem[];
}

/** Rules in force on `date`, one per type; if seasonal rules overlap the latest-started wins. */
export function rulesOn(rules: WasteRule[], date: string): WasteRule[] {
  const weekday = weekdayOf(date);
  const byType = new Map<string, WasteRule>();
  for (const r of rules) {
    if (r.weekday !== weekday || r.activeFrom > date || (r.activeTo !== null && date > r.activeTo)) continue;
    const best = byType.get(r.type);
    if (!best || r.activeFrom > best.activeFrom) byType.set(r.type, r);
  }
  return [...byType.values()];
}

/** The exception for (date, type): a type-specific one wins over a whole-neighborhood one. */
function exceptionFor(exceptions: WasteExceptionRule[], date: string, type: string): WasteExceptionRule | undefined {
  return exceptions.find((e) => e.date === date && e.type === type) ?? exceptions.find((e) => e.date === date && e.type === null);
}

/**
 * Day-by-day collections from `from` to `to` (inclusive). Exceptions only change collections
 * that exist; they never invent one. A moved collection also shows on its new day.
 */
export function wasteDays(rules: WasteRule[], exceptions: WasteExceptionRule[], from: string, to: string): WasteDay[] {
  const days: WasteDay[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const items: WasteItem[] = [];
    for (const r of rulesOn(rules, d)) {
      const ex = exceptionFor(exceptions, d, r.type);
      const base = { type: r.type, timeNote: r.timeNote, note: r.note };
      if (!ex) items.push({ ...base, status: 'SCHEDULED', reason: null, otherDate: null });
      else if (ex.kind === 'CANCELLED') items.push({ ...base, status: 'CANCELLED', reason: ex.reason, otherDate: null });
      else items.push({ ...base, status: 'MOVED_AWAY', reason: ex.reason, otherDate: ex.movedTo });
    }
    // Collections moved onto this day from another one (which may lie outside the range).
    for (const ex of exceptions) {
      if (ex.kind !== 'MOVED' || ex.movedTo !== d) continue;
      for (const r of rulesOn(rules, ex.date)) {
        if (exceptionFor(exceptions, ex.date, r.type) !== ex) continue;
        items.push({ type: r.type, timeNote: r.timeNote, note: r.note, status: 'MOVED_HERE', reason: ex.reason, otherDate: ex.date });
      }
    }
    days.push({ date: d, items });
  }
  return days;
}

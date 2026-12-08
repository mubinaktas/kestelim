import { istanbulDate } from '../common/istanbul-time';

/** A duty shift as absolute instants; it may cross midnight (e.g. 18:30 → 08:30 next day). */
export interface DutyWindow {
  startsAt: Date;
  endsAt: Date;
}

/** Longest shift we accept from a source; Sunday/holiday shifts are 24 h. */
export const MAX_SHIFT_HOURS = 48;

export function isValidWindow(w: DutyWindow): boolean {
  const ms = w.endsAt.getTime() - w.startsAt.getTime();
  return ms > 0 && ms <= MAX_SHIFT_HOURS * 3600_000;
}

/** Half-open interval: on duty from the first minute, off duty at the end minute. */
export function isOnDutyAt(w: DutyWindow, at: Date): boolean {
  const t = at.getTime();
  return w.startsAt.getTime() <= t && t < w.endsAt.getTime();
}

/** Istanbul calendar day a shift belongs to: the day it starts (pharmacy_duty_days.date). */
export function dutyDayOf(w: DutyWindow): string {
  return istanbulDate(w.startsAt);
}

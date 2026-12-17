/** Pure outage rules (CLAUDE.md §6.7, docs/KARARLAR.md K-086). */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Resolved or past outages stay visible this long, so "su geldi mi?" has an answer. */
export const RECENT_MS = DAY;
/** Planned outages are listed at most this far ahead. */
export const LOOKAHEAD_MS = 14 * DAY;
export const MAX_OUTAGE_MS = 30 * DAY;

export type OutageStatus = 'PLANNED' | 'ACTIVE' | 'RESOLVED' | 'ENDED';

export interface OutageTimes {
  startsAt: Date;
  endsAt: Date | null;
  resolvedAt: Date | null;
}

/**
 * RESOLVED = staff confirmed it is over. ENDED = the expected end has passed without a
 * confirmation (shown as "tahmini bitiş geçti", not as fixed).
 */
export function outageStatus(o: OutageTimes, now: Date): OutageStatus {
  if (o.resolvedAt) return 'RESOLVED';
  if (now < o.startsAt) return 'PLANNED';
  if (o.endsAt && o.endsAt <= now) return 'ENDED';
  return 'ACTIVE';
}

/** Listing order: active first, then planned by start, then recently over. */
export function sortOutages<T extends OutageTimes>(items: T[], now: Date): T[] {
  const rank: Record<OutageStatus, number> = { ACTIVE: 0, PLANNED: 1, ENDED: 2, RESOLVED: 3 };
  return [...items].sort(
    (a, b) => rank[outageStatus(a, now)] - rank[outageStatus(b, now)] || a.startsAt.getTime() - b.startsAt.getTime(),
  );
}

export function outageTimeErrors(o: { startsAt: Date; endsAt: Date | null }, now: Date, opts: { isNew: boolean }): string[] {
  const errors: string[] = [];
  if (opts.isNew && o.startsAt.getTime() < now.getTime() - 7 * DAY) errors.push('startsAt');
  if (o.startsAt.getTime() > now.getTime() + 180 * DAY) errors.push('startsAt');
  if (o.endsAt) {
    const length = o.endsAt.getTime() - o.startsAt.getTime();
    if (length <= 0 || length > MAX_OUTAGE_MS) errors.push('endsAt');
  }
  return [...new Set(errors)];
}

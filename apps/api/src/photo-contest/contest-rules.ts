import { createHash } from 'node:crypto';

/** Pure rules for the photo contest "Hemşehri Objektifi" (CLAUDE.md §7, docs/KARARLAR.md K-089). */

export type ContestPhase = 'DRAFT' | 'UPCOMING' | 'SUBMISSIONS' | 'JUDGING' | 'VOTING' | 'COUNTING' | 'RESULTS';

export interface ContestTimes {
  publishedAt: Date | null;
  resultsPublishedAt: Date | null;
  submissionsOpenAt: Date;
  submissionsCloseAt: Date;
  votingOpensAt: Date;
  votingClosesAt: Date;
}

/**
 * DRAFT (hidden) → UPCOMING → SUBMISSIONS (photos accepted) → JUDGING (staff review, nothing to vote on yet)
 * → VOTING → COUNTING (vote closed, ranking not public) → RESULTS (staff published the ranking).
 */
export function contestPhase(c: ContestTimes, now: Date): ContestPhase {
  if (!c.publishedAt) return 'DRAFT';
  if (now < c.submissionsOpenAt) return 'UPCOMING';
  if (now < c.submissionsCloseAt) return 'SUBMISSIONS';
  if (now < c.votingOpensAt) return 'JUDGING';
  if (now < c.votingClosesAt) return 'VOTING';
  return c.resultsPublishedAt ? 'RESULTS' : 'COUNTING';
}

/** Field names that are wrong; empty when the phases are in order. */
export function timelineErrors(c: Pick<ContestTimes, 'submissionsOpenAt' | 'submissionsCloseAt' | 'votingOpensAt' | 'votingClosesAt'>): string[] {
  const errors: string[] = [];
  if (c.submissionsOpenAt >= c.submissionsCloseAt) errors.push('submissionsCloseAt');
  if (c.votingOpensAt < c.submissionsCloseAt) errors.push('votingOpensAt');
  if (c.votingClosesAt <= c.votingOpensAt) errors.push('votingClosesAt');
  return errors;
}

export interface Tally {
  id: string;
  votes: number;
  createdAt: Date;
}

/**
 * Competition ranking ("1224"): equal votes share a rank, so nobody is ranked behind someone with the
 * same score because they entered a day later. Display order within a tie is by entry time.
 */
export function rank<T extends Tally>(entries: T[]): (T & { rank: number })[] {
  const sorted = [...entries].sort((a, b) => b.votes - a.votes || +a.createdAt - +b.createdAt || a.id.localeCompare(b.id));
  return sorted.map((e, i) => ({ ...e, rank: i > 0 && sorted[i - 1].votes === e.votes ? 0 : i + 1 })).reduce<(T & { rank: number })[]>((acc, e) => {
    acc.push({ ...e, rank: e.rank === 0 ? acc[acc.length - 1].rank : e.rank });
    return acc;
  }, []);
}

/**
 * Stable per-contest order for the voting gallery that does not favour early entries (the first photos
 * on a screen collect more votes): sorted by a hash of contest and entry id.
 */
export function ballotOrder<T extends { id: string }>(contestId: string, entries: T[]): T[] {
  const key = (id: string): string => createHash('sha1').update(`${contestId}:${id}`).digest('hex');
  return [...entries].sort((a, b) => key(a.id).localeCompare(key(b.id)));
}

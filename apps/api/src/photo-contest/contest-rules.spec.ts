import { ballotOrder, contestPhase, rank, timelineErrors } from './contest-rules';

const d = (s: string) => new Date(`2026-${s}T12:00:00Z`);
const c = {
  publishedAt: d('01-01'),
  resultsPublishedAt: null as Date | null,
  submissionsOpenAt: d('02-01'),
  submissionsCloseAt: d('02-15'),
  votingOpensAt: d('02-20'),
  votingClosesAt: d('03-01'),
};

describe('contest phases', () => {
  it('walks through every phase, boundaries belong to the later phase', () => {
    expect(contestPhase({ ...c, publishedAt: null }, d('02-05'))).toBe('DRAFT');
    expect(contestPhase(c, d('01-15'))).toBe('UPCOMING');
    expect(contestPhase(c, d('02-01'))).toBe('SUBMISSIONS');
    expect(contestPhase(c, d('02-14'))).toBe('SUBMISSIONS');
    expect(contestPhase(c, d('02-15'))).toBe('JUDGING');
    expect(contestPhase(c, d('02-20'))).toBe('VOTING');
    expect(contestPhase(c, d('03-01'))).toBe('COUNTING');
    expect(contestPhase({ ...c, resultsPublishedAt: d('03-02') }, d('03-05'))).toBe('RESULTS');
  });

  it('results published early do not open the results before voting ended', () => {
    expect(contestPhase({ ...c, resultsPublishedAt: d('02-10') }, d('02-25'))).toBe('VOTING');
  });

  it('timeline must be ordered', () => {
    expect(timelineErrors(c)).toEqual([]);
    expect(timelineErrors({ ...c, submissionsCloseAt: d('01-01') })).toEqual(['submissionsCloseAt']);
    expect(timelineErrors({ ...c, votingOpensAt: d('02-10') })).toEqual(['votingOpensAt']);
    expect(timelineErrors({ ...c, votingClosesAt: d('02-20') })).toEqual(['votingClosesAt']);
    expect(timelineErrors({ ...c, votingOpensAt: c.submissionsCloseAt })).toEqual([]); // voting may start right at the close
  });
});

describe('ranking', () => {
  it('ties share a rank and the next rank skips', () => {
    const r = rank([
      { id: 'a', votes: 5, createdAt: d('02-03') },
      { id: 'b', votes: 9, createdAt: d('02-05') },
      { id: 'c', votes: 5, createdAt: d('02-02') },
      { id: 'd', votes: 1, createdAt: d('02-01') },
    ]);
    expect(r.map((x) => [x.id, x.rank])).toEqual([
      ['b', 1],
      ['c', 2],
      ['a', 2],
      ['d', 4],
    ]);
  });

  it('empty and single', () => {
    expect(rank([])).toEqual([]);
    expect(rank([{ id: 'x', votes: 0, createdAt: d('02-01') }])[0].rank).toBe(1);
  });
});

describe('ballot order', () => {
  it('is stable, per contest, and not the submission order', () => {
    const entries = Array.from({ length: 20 }, (_, i) => ({ id: `entry-${String(i).padStart(2, '0')}` }));
    const a = ballotOrder('contest-1', entries).map((e) => e.id);
    expect(ballotOrder('contest-1', [...entries].reverse()).map((e) => e.id)).toEqual(a);
    expect(ballotOrder('contest-2', entries).map((e) => e.id)).not.toEqual(a);
    expect(a).not.toEqual(entries.map((e) => e.id));
    expect(new Set(a).size).toBe(20);
  });
});

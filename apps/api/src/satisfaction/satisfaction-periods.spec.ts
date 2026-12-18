import { trendWindows } from './satisfaction-periods';

describe('trendWindows (Istanbul calendar, K-115)', () => {
  it('weeks start on Monday in Istanbul time; the current week is last', () => {
    // 2026-12-20 is a Sunday; 23:30 Istanbul = 20:30 UTC.
    const w = trendWindows('week', 3, new Date('2026-12-20T20:30:00Z'));
    expect(w.map((x) => [x.from, x.to])).toEqual([
      ['2026-11-30', '2026-12-06'],
      ['2026-12-07', '2026-12-13'],
      ['2026-12-14', '2026-12-20'],
    ]);
    expect(w[2].start.toISOString()).toBe('2026-12-13T21:00:00.000Z');
    expect(w[2].end.toISOString()).toBe('2026-12-20T21:00:00.000Z');
  });

  it('after midnight Istanbul a new week begins even though UTC is still Sunday', () => {
    const w = trendWindows('week', 1, new Date('2026-12-20T21:30:00Z')); // Monday 00:30 Istanbul
    expect(w[0].from).toBe('2026-12-21');
  });

  it('months cross the year boundary', () => {
    const w = trendWindows('month', 3, new Date('2027-01-10T10:00:00Z'));
    expect(w.map((x) => [x.from, x.to])).toEqual([
      ['2026-11-01', '2026-11-30'],
      ['2026-12-01', '2026-12-31'],
      ['2027-01-01', '2027-01-31'],
    ]);
  });
});

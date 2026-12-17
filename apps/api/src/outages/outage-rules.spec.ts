import { outageStatus, outageTimeErrors, sortOutages } from './outage-rules';

const now = new Date('2026-12-17T10:00:00Z');
const at = (h: number) => new Date(now.getTime() + h * 3_600_000);

describe('outage rules', () => {
  it('status: planned, active (also with unknown end), ended without confirmation, resolved', () => {
    expect(outageStatus({ startsAt: at(2), endsAt: at(5), resolvedAt: null }, now)).toBe('PLANNED');
    expect(outageStatus({ startsAt: at(-2), endsAt: null, resolvedAt: null }, now)).toBe('ACTIVE');
    expect(outageStatus({ startsAt: at(-5), endsAt: at(-1), resolvedAt: null }, now)).toBe('ENDED');
    expect(outageStatus({ startsAt: at(-5), endsAt: at(5), resolvedAt: at(-1) }, now)).toBe('RESOLVED');
  });

  it('sorts active first, then planned by start, then over', () => {
    const items = [
      { id: 'r', startsAt: at(-9), endsAt: null, resolvedAt: at(-1) },
      { id: 'p2', startsAt: at(9), endsAt: null, resolvedAt: null },
      { id: 'a', startsAt: at(-1), endsAt: null, resolvedAt: null },
      { id: 'p1', startsAt: at(3), endsAt: null, resolvedAt: null },
    ];
    expect(sortOutages(items, now).map((i) => i.id)).toEqual(['a', 'p1', 'p2', 'r']);
  });

  it('times: end after start, at most 30 days, no stale or far-future entries', () => {
    expect(outageTimeErrors({ startsAt: at(1), endsAt: at(4) }, now, { isNew: true })).toEqual([]);
    expect(outageTimeErrors({ startsAt: at(1), endsAt: at(1) }, now, { isNew: true })).toEqual(['endsAt']);
    expect(outageTimeErrors({ startsAt: at(1), endsAt: at(31 * 24 + 1) }, now, { isNew: true })).toEqual(['endsAt']);
    expect(outageTimeErrors({ startsAt: at(-8 * 24), endsAt: null }, now, { isNew: true })).toEqual(['startsAt']);
    expect(outageTimeErrors({ startsAt: at(-8 * 24), endsAt: null }, now, { isNew: false })).toEqual([]);
    expect(outageTimeErrors({ startsAt: at(181 * 24), endsAt: null }, now, { isNew: true })).toEqual(['startsAt']);
  });
});

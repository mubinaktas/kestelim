import { WasteExceptionRule, WasteRule, wasteDays } from './waste-days';

// 2026-12-14 is a Monday.
const rule = (over: Partial<WasteRule>): WasteRule => ({
  id: 'r',
  type: 'HOUSEHOLD',
  weekday: 0,
  timeNote: '20:00 sonrası',
  note: null,
  activeFrom: '2026-01-01',
  activeTo: null,
  ...over,
});
const ex = (over: Partial<WasteExceptionRule>): WasteExceptionRule => ({
  id: 'e',
  type: null,
  date: '2026-12-14',
  kind: 'CANCELLED',
  movedTo: null,
  reason: 'Bayram',
  ...over,
});
const statuses = (days: ReturnType<typeof wasteDays>) =>
  days.flatMap((d) => d.items.map((i) => `${d.date} ${i.type} ${i.status}${i.otherDate ? ` ${i.otherDate}` : ''}`));

describe('waste collection days', () => {
  it('weekly rules by weekday and validity window; latest seasonal rule wins per type', () => {
    const rules = [
      rule({ id: 'a' }),
      rule({ id: 'b', type: 'RECYCLING', weekday: 2 }),
      rule({ id: 'c', timeNote: 'Kış: 18:00 sonrası', activeFrom: '2026-12-01' }),
      rule({ id: 'd', weekday: 3, activeTo: '2026-12-01' }),
    ];
    const days = wasteDays(rules, [], '2026-12-14', '2026-12-20');
    expect(statuses(days)).toEqual(['2026-12-14 HOUSEHOLD SCHEDULED', '2026-12-16 RECYCLING SCHEDULED']);
    expect(days[0].items[0].timeNote).toBe('Kış: 18:00 sonrası');
    expect(days).toHaveLength(7);
  });

  it('cancellations: type-specific beats whole-neighborhood; never invent a collection', () => {
    const rules = [rule({}), rule({ id: 'b', type: 'RECYCLING' })];
    const exceptions = [ex({}), ex({ id: 'x', type: 'RECYCLING', kind: 'MOVED', movedTo: '2026-12-15' }), ex({ id: 'y', date: '2026-12-17' })];
    expect(statuses(wasteDays(rules, exceptions, '2026-12-14', '2026-12-17'))).toEqual([
      '2026-12-14 HOUSEHOLD CANCELLED',
      '2026-12-14 RECYCLING MOVED_AWAY 2026-12-15',
      '2026-12-15 RECYCLING MOVED_HERE 2026-12-14',
    ]);
  });

  it('a collection moved into the range from outside it still shows', () => {
    const exceptions = [ex({ kind: 'MOVED', movedTo: '2026-12-16' })];
    expect(statuses(wasteDays([rule({})], exceptions, '2026-12-16', '2026-12-16'))).toEqual(['2026-12-16 HOUSEHOLD MOVED_HERE 2026-12-14']);
  });
});

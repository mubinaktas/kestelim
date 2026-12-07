import {
  addDays,
  isOpenAt,
  MarketException,
  MarketWithRules,
  occurrenceOn,
  occurrencesOn,
  ruleFor,
  weekdayOf,
  WeeklyRule,
} from './market-day';

// 2026-12-07 is a Monday. All data is [ÖRNEK].
const MON = '2026-12-07';
const WED = '2026-12-09';
const THU = '2026-12-10';

const rule = (weekday: number, opens = 480, closes = 1080, activeFrom = '2026-01-01', activeTo: string | null = null): WeeklyRule => ({
  weekday,
  opensAtMinute: opens,
  closesAtMinute: closes,
  activeFrom,
  activeTo,
});

const exception = (date: string, over: Partial<MarketException>): MarketException => ({
  date,
  type: 'CANCELLED',
  note: '[ÖRNEK] not',
  movedAddress: null,
  movedLat: null,
  movedLng: null,
  newOpensAtMinute: null,
  newClosesAtMinute: null,
  ...over,
});

const market = (name: string, rules: WeeklyRule[], exceptions: MarketException[] = []): MarketWithRules => ({
  market: {
    id: name,
    name,
    neighborhoodName: '[ÖRNEK] Mahalle',
    address: `[ÖRNEK] ${name} adresi`,
    lat: 40.2,
    lng: 29.2,
    description: null,
    transportInfo: null,
  },
  rules,
  exceptions,
});

describe('calendar helpers', () => {
  it('numbers weekdays from Monday = 0 to Sunday = 6', () => {
    expect(weekdayOf(MON)).toBe(0);
    expect(weekdayOf(WED)).toBe(2);
    expect(weekdayOf('2026-12-13')).toBe(6);
  });

  it('adds days across month, year and leap-day boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('ruleFor', () => {
  it('treats activeFrom and activeTo as inclusive', () => {
    const r = rule(2, 480, 1080, WED, WED);
    expect(ruleFor([r], WED)).toBe(r);
    expect(ruleFor([r], addDays(WED, 7))).toBeNull();
  });

  it('picks the most recently started rule when seasonal rules overlap', () => {
    const yearRound = rule(2, 480, 1080, '2026-01-01');
    const winter = rule(2, 540, 1020, '2026-11-01', '2027-03-31');
    expect(ruleFor([yearRound, winter], WED)).toBe(winter);
    expect(ruleFor([yearRound, winter], '2027-04-07')).toBe(yearRound);
  });
});

describe('occurrenceOn', () => {
  it('turns Istanbul wall-clock hours into UTC instants (UTC+3)', () => {
    const o = occurrenceOn(market('Çarşamba Pazarı', [rule(2)]), WED)!;
    expect(o.status).toBe('SCHEDULED');
    expect(o.opensAt?.toISOString()).toBe('2026-12-09T05:00:00.000Z');
    expect(o.closesAt?.toISOString()).toBe('2026-12-09T15:00:00.000Z');
    expect(o.opensAtLocal).toBe('08:00');
    expect(o.closesAtLocal).toBe('18:00');
  });

  it('accepts a market that closes at midnight', () => {
    const o = occurrenceOn(market('Gece Pazarı', [rule(2, 1080, 1440)]), WED)!;
    expect(o.closesAt?.toISOString()).toBe('2026-12-09T21:00:00.000Z');
    expect(o.closesAtLocal).toBe('24:00');
  });

  it('returns null on a day the market is not set up', () => {
    expect(occurrenceOn(market('Çarşamba Pazarı', [rule(2)]), THU)).toBeNull();
  });

  it('keeps a cancelled market in the list, without hours, with the reason', () => {
    const o = occurrenceOn(
      market('Çarşamba Pazarı', [rule(2)], [exception(WED, { type: 'CANCELLED', note: '[ÖRNEK] Bayram' })]),
      WED,
    )!;
    expect(o).toMatchObject({ status: 'CANCELLED', opensAt: null, closesAt: null, note: '[ÖRNEK] Bayram' });
  });

  it('uses the new location for a moved market and keeps its hours', () => {
    const o = occurrenceOn(
      market('Çarşamba Pazarı', [rule(2)], [
        exception(WED, { type: 'MOVED', movedAddress: '[ÖRNEK] Yeni yer', movedLat: 40.3, movedLng: 29.3 }),
      ]),
      WED,
    )!;
    expect(o).toMatchObject({ status: 'MOVED', address: '[ÖRNEK] Yeni yer', lat: 40.3, lng: 29.3, opensAtLocal: '08:00' });
  });

  it('applies changed hours, and ignores an impossible time range', () => {
    const changed = occurrenceOn(
      market('A', [rule(2)], [exception(WED, { type: 'TIME_CHANGED', newOpensAtMinute: 600, newClosesAtMinute: 900 })]),
      WED,
    )!;
    expect([changed.status, changed.opensAtLocal, changed.closesAtLocal]).toEqual(['TIME_CHANGED', '10:00', '15:00']);

    const broken = occurrenceOn(
      market('B', [rule(2)], [exception(WED, { type: 'TIME_CHANGED', newOpensAtMinute: 900, newClosesAtMinute: 600 })]),
      WED,
    )!;
    expect([broken.opensAtLocal, broken.closesAtLocal]).toEqual(['08:00', '18:00']);
  });

  it('never invents a market day from an exception', () => {
    const o = occurrenceOn(market('A', [rule(2)], [exception(THU, { type: 'TIME_CHANGED', newOpensAtMinute: 600, newClosesAtMinute: 900 })]), THU);
    expect(o).toBeNull();
  });
});

describe('occurrencesOn', () => {
  it('lists notices first, then by opening time, then in Turkish alphabetical order', () => {
    const list = occurrencesOn(
      [
        market('Dere Pazarı', [rule(2, 480)]),
        market('Çarşamba Pazarı', [rule(2, 480)]),
        market('Akşam Pazarı', [rule(2, 900, 1260)]),
        market('İptal Pazarı', [rule(2, 600)], [exception(WED, { type: 'CANCELLED' })]),
        market('Perşembe Pazarı', [rule(3)]),
      ],
      WED,
    );
    expect(list.map((o) => o.market.name)).toEqual(['İptal Pazarı', 'Çarşamba Pazarı', 'Dere Pazarı', 'Akşam Pazarı']);
  });
});

describe('isOpenAt', () => {
  const o = occurrenceOn(market('A', [rule(2)]), WED)!;

  it('is open from the opening minute and closed at the closing minute', () => {
    expect(isOpenAt(o, new Date('2026-12-09T04:59:59.999Z'))).toBe(false);
    expect(isOpenAt(o, new Date('2026-12-09T05:00:00.000Z'))).toBe(true);
    expect(isOpenAt(o, new Date('2026-12-09T14:59:59.999Z'))).toBe(true);
    expect(isOpenAt(o, new Date('2026-12-09T15:00:00.000Z'))).toBe(false);
  });

  it('is never open when cancelled', () => {
    const cancelled = occurrenceOn(market('A', [rule(2)], [exception(WED, { type: 'CANCELLED' })]), WED)!;
    expect(isOpenAt(cancelled, new Date('2026-12-09T09:00:00.000Z'))).toBe(false);
  });
});

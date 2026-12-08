import { addDays, dateRange, isLocalDate, localDateOf, localDayBounds, localInstant, weekdayOf } from './local-time';

describe('Europe/Istanbul local time (fixed UTC+3)', () => {
  it('maps local wall clock to UTC and back across midnight', () => {
    expect(localInstant('2026-12-07', 9 * 60).toISOString()).toBe('2026-12-07T06:00:00.000Z');
    expect(localInstant('2026-12-07', 0).toISOString()).toBe('2026-12-06T21:00:00.000Z');
    expect(localDateOf(new Date('2026-12-06T21:00:00Z'))).toBe('2026-12-07');
    expect(localDateOf(new Date('2026-12-06T20:59:59Z'))).toBe('2026-12-06');
  });

  it('weekday: Monday = 0, Sunday = 6', () => {
    expect(weekdayOf('2026-12-07')).toBe(0);
    expect(weekdayOf('2026-12-13')).toBe(6);
  });

  it('date arithmetic across month and year ends; validates dates', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(dateRange('2027-02-27', '2027-03-01')).toEqual(['2027-02-27', '2027-02-28', '2027-03-01']);
    expect(isLocalDate('2027-02-29')).toBe(false);
    expect(isLocalDate('2028-02-29')).toBe(true);
    expect(() => localInstant('2026-13-01')).toThrow();
    expect(localDayBounds('2026-12-07')).toEqual({
      start: new Date('2026-12-06T21:00:00Z'),
      end: new Date('2026-12-07T21:00:00Z'),
    });
  });
});

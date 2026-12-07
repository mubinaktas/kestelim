import {
  istanbulDate,
  istanbulDayBounds,
  istanbulToInstant,
  parseTurkishDateTime,
} from '../common/istanbul-time';
import { dutyDayOf, isOnDutyAt, isValidWindow } from './duty-window';

const at = (iso: string) => new Date(iso);

describe('Istanbul time helpers', () => {
  it('converts Istanbul wall time to UTC (+03:00)', () => {
    expect(parseTurkishDateTime('07.12.2026 18:30')?.toISOString()).toBe('2026-12-07T15:30:00.000Z');
    expect(parseTurkishDateTime('08.12.2026 08:30')?.toISOString()).toBe('2026-12-08T05:30:00.000Z');
  });

  it('rejects impossible or malformed dates instead of rolling over', () => {
    expect(parseTurkishDateTime('31.02.2026 10:00')).toBeNull();
    expect(parseTurkishDateTime('07.12.2026 24:00')).toBeNull();
    expect(parseTurkishDateTime('7.12.2026 18:30')).toBeNull();
    expect(parseTurkishDateTime('2026-12-07 18:30')).toBeNull();
    expect(istanbulToInstant({ year: 2026, month: 13, day: 1, hour: 0, minute: 0 })).toBeNull();
  });

  it('reports the Istanbul calendar day even when the UTC day differs', () => {
    // 02:00 in Istanbul on 8 December is still 7 December in UTC.
    expect(istanbulDate(at('2026-12-07T23:00:00Z'))).toBe('2026-12-08');
    expect(istanbulDate(at('2026-12-07T20:59:00Z'))).toBe('2026-12-07');
  });

  it('gives day bounds in Istanbul time', () => {
    const b = istanbulDayBounds('2026-12-08');
    expect(b?.start.toISOString()).toBe('2026-12-07T21:00:00.000Z');
    expect(b?.end.toISOString()).toBe('2026-12-08T21:00:00.000Z');
    expect(istanbulDayBounds('2026-12-32')).toBeNull();
    expect(istanbulDayBounds('08.12.2026')).toBeNull();
  });

  it('crosses month and year ends', () => {
    expect(istanbulDayBounds('2026-12-31')?.end.toISOString()).toBe('2026-12-31T21:00:00.000Z');
    expect(parseTurkishDateTime('01.01.2027 08:30')?.toISOString()).toBe('2027-01-01T05:30:00.000Z');
  });
});

describe('duty window (shift crossing midnight)', () => {
  // 7 Dec 18:30 → 8 Dec 08:30 Istanbul time.
  const shift = {
    startsAt: parseTurkishDateTime('07.12.2026 18:30')!,
    endsAt: parseTurkishDateTime('08.12.2026 08:30')!,
  };

  it('is on duty after midnight', () => {
    expect(isOnDutyAt(shift, parseTurkishDateTime('08.12.2026 00:30')!)).toBe(true);
    expect(isOnDutyAt(shift, parseTurkishDateTime('08.12.2026 08:29')!)).toBe(true);
  });

  it('is on duty from its first minute and off at its end minute', () => {
    expect(isOnDutyAt(shift, parseTurkishDateTime('07.12.2026 18:30')!)).toBe(true);
    expect(isOnDutyAt(shift, parseTurkishDateTime('07.12.2026 18:29')!)).toBe(false);
    expect(isOnDutyAt(shift, parseTurkishDateTime('08.12.2026 08:30')!)).toBe(false);
  });

  it('belongs to the day it starts on', () => {
    expect(dutyDayOf(shift)).toBe('2026-12-07');
  });

  it('accepts a 24-hour Sunday shift and rejects reversed or overlong ones', () => {
    const sunday = {
      startsAt: parseTurkishDateTime('13.12.2026 08:30')!,
      endsAt: parseTurkishDateTime('14.12.2026 08:30')!,
    };
    expect(isValidWindow(sunday)).toBe(true);
    expect(isValidWindow(shift)).toBe(true);
    expect(isValidWindow({ startsAt: shift.endsAt, endsAt: shift.startsAt })).toBe(false);
    expect(isValidWindow({ startsAt: shift.startsAt, endsAt: shift.startsAt })).toBe(false);
    expect(
      isValidWindow({ startsAt: shift.startsAt, endsAt: parseTurkishDateTime('10.12.2026 08:30')! }),
    ).toBe(false);
  });
});

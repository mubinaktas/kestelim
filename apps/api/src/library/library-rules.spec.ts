import { checkWindow, DEFAULT_LIBRARY_RULES, libraryQrPayload, limitsFor, parseExamPeriods, parseLibraryQr } from './library-rules';

const rules = { ...DEFAULT_LIBRARY_RULES, examPeriods: [{ from: '2027-01-04', to: '2027-01-22', maxMinutesPerDay: 240, maxBlockMinutes: 120 }] };

describe('library rules', () => {
  it.each([
    [540, 600, null],
    [545, 600, 'NOT_ALIGNED'],
    [600, 600, 'NOT_ALIGNED'],
    [480, 540, 'OUTSIDE_HOURS'],
    [1410, 1470, 'OUTSIDE_HOURS'],
    [1380, 1440, null],
    [540, 750, 'TOO_LONG'],
  ] as const)('%s–%s → %s', (start, end, expected) => {
    expect(checkWindow(rules, '2026-12-08', start, end)).toBe(expected);
  });

  it('exam periods tighten the daily and block limits', () => {
    expect(limitsFor(rules, '2027-01-10')).toEqual({ maxMinutesPerDay: 240, maxBlockMinutes: 120 });
    expect(limitsFor(rules, '2027-01-23')).toEqual({ maxMinutesPerDay: 360, maxBlockMinutes: 180 });
    expect(checkWindow(rules, '2027-01-10', 540, 720)).toBe('TOO_LONG');
  });

  it('ignores malformed exam period JSON; QR round-trips', () => {
    expect(parseExamPeriods([{ from: '2027-01-01' }, 'x', { from: '2027-01-01', to: '2027-01-02' }])).toHaveLength(1);
    expect(parseExamPeriods(null)).toEqual([]);
    const id = '0193a1b2-0000-7000-8000-000000000001';
    expect(parseLibraryQr(libraryQrPayload(id, 'ACD347'))).toEqual({ reservationId: id, code: 'ACD347' });
    expect(parseLibraryQr(`KESTELIM:APPT:1:${id}:ACD347`)).toBeNull();
  });
});

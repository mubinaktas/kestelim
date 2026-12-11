import {
  checkCoordinates,
  checkException,
  checkPhotoRights,
  checkPublishWindow,
  checkScheduleRule,
  checkSourceDate,
  ContentRuleError,
  formatClock,
  parseClock,
} from './content-rules';

const codeOf = (fn: () => unknown): string | null => {
  try {
    fn();
  } catch (e) {
    if (e instanceof ContentRuleError) return e.code;
    throw e;
  }
  return null;
};

const fields = (fn: () => unknown): string[] => {
  try {
    fn();
  } catch (e) {
    if (e instanceof ContentRuleError) return e.fields;
    throw e;
  }
  return [];
};

describe('content rules', () => {
  it('parses and formats clock times, 24:00 only as a closing time', () => {
    expect(parseClock('08:00', 'x')).toBe(480);
    expect(parseClock('24:00', 'x')).toBe(1440);
    expect(formatClock(1110)).toBe('18:30');
    expect(fields(() => parseClock('8:00', 'opensAt'))).toEqual(['opensAt']);
    expect(fields(() => parseClock('24:30', 'closesAt'))).toEqual(['closesAt']);
  });

  it('weekly rule: weekday 0-6, opens before closes, ordered date range', () => {
    const ok = checkScheduleRule({ weekday: 2, opensAt: '08:00', closesAt: '18:00', activeFrom: '2026-01-01', activeTo: null });
    expect(ok).toEqual({ weekday: 2, opensAtMinute: 480, closesAtMinute: 1080, activeFrom: '2026-01-01', activeTo: null });
    expect(fields(() => checkScheduleRule({ ...ok, opensAt: '08:00', closesAt: '18:00', weekday: 7 }))).toEqual(['weekday']);
    expect(fields(() => checkScheduleRule({ ...ok, opensAt: '18:00', closesAt: '08:00' }))).toEqual(['opensAt', 'closesAt']);
    expect(
      codeOf(() => checkScheduleRule({ weekday: 1, opensAt: '08:00', closesAt: '18:00', activeFrom: '2026-05-01', activeTo: '2026-04-01' })),
    ).toBe('DATE_RANGE_INVALID');
    expect(fields(() => checkScheduleRule({ weekday: 1, opensAt: '08:00', closesAt: '18:00', activeFrom: '2026-02-30', activeTo: null }))).toEqual([
      'activeFrom',
    ]);
  });

  describe('market exceptions', () => {
    const today = '2026-12-08';

    it('a cancellation stores no move or time fields even if they were sent', () => {
      const r = checkException(
        { date: '2026-12-10', type: 'CANCELLED', note: ' Bayram nedeniyle kurulmayacak ', movedAddress: 'x', newOpensAt: '09:00' },
        today,
      );
      expect(r).toEqual({
        date: '2026-12-10',
        type: 'CANCELLED',
        note: 'Bayram nedeniyle kurulmayacak',
        movedAddress: null,
        movedLat: null,
        movedLng: null,
        newOpensAtMinute: null,
        newClosesAtMinute: null,
      });
    });

    it('a move needs the new address; coordinates come in pairs', () => {
      expect(fields(() => checkException({ date: '2026-12-10', type: 'MOVED', note: 'Yol çalışması' }, today))).toEqual(['movedAddress']);
      expect(
        fields(() => checkException({ date: '2026-12-10', type: 'MOVED', note: 'Yol çalışması', movedAddress: 'Yeni yer', movedLat: 40.2 }, today)),
      ).toEqual(['movedLat', 'movedLng']);
      expect(
        checkException({ date: '2026-12-10', type: 'MOVED', note: 'Yol çalışması', movedAddress: ' Yeni yer ' }, today).movedAddress,
      ).toBe('Yeni yer');
    });

    it('a time change needs both new times in order', () => {
      expect(fields(() => checkException({ date: '2026-12-10', type: 'TIME_CHANGED', note: 'Kısa gün', newOpensAt: '08:00' }, today))).toEqual([
        'newClosesAt',
      ]);
      const r = checkException({ date: '2026-12-10', type: 'TIME_CHANGED', note: 'Kısa gün', newOpensAt: '08:00', newClosesAt: '13:00' }, today);
      expect([r.newOpensAtMinute, r.newClosesAtMinute]).toEqual([480, 780]);
    });

    it('rejects dates far in the past or future (typos) and empty notes', () => {
      expect(codeOf(() => checkException({ date: '2025-12-10', type: 'CANCELLED', note: 'x yok' }, today))).toBe('DATE_RANGE_INVALID');
      expect(() => checkException({ date: '2028-12-10', type: 'CANCELLED', note: 'x yok' }, today)).toThrow(ContentRuleError);
      expect(fields(() => checkException({ date: '2026-12-10', type: 'CANCELLED', note: '  ' }, today))).toEqual(['note']);
    });
  });

  it('publish window: end after start, at most a year', () => {
    const start = new Date('2026-12-08T09:00:00Z');
    expect(() => checkPublishWindow(start, null)).not.toThrow();
    expect(() => checkPublishWindow(start, new Date('2026-12-08T09:00:00Z'))).toThrow(ContentRuleError);
    expect(() => checkPublishWindow(start, new Date('2028-12-08T09:00:00Z'))).toThrow(ContentRuleError);
    expect(() => checkPublishWindow(start, new Date('2026-12-09T09:00:00Z'))).not.toThrow();
  });

  it('source check date cannot be in the future', () => {
    expect(checkSourceDate('2026-12-08', '2026-12-08')).toBe('2026-12-08');
    expect(fields(() => checkSourceDate('2026-12-09', '2026-12-08'))).toEqual(['sourceCheckedOn']);
    expect(fields(() => checkSourceDate('dün', '2026-12-08'))).toEqual(['sourceCheckedOn']);
  });

  it('photo rights: permission licenses need a note, open licenses a link', () => {
    expect(() => checkPhotoRights('OWN_WORK', null, null)).not.toThrow();
    expect(fields(() => checkPhotoRights('MUNICIPALITY_PERMISSION', ' ', null))).toEqual(['licenseNote']);
    expect(fields(() => checkPhotoRights('CC_BY', null, null))).toEqual(['sourceUrl']);
    expect(fields(() => checkPhotoRights('CC_BY', null, 'javascript:alert(1)'))).toEqual(['sourceUrl']);
    expect(() => checkPhotoRights('CC0', null, 'https://commons.wikimedia.org/wiki/File:x.jpg')).not.toThrow();
  });

  it('coordinates come in pairs', () => {
    expect(() => checkCoordinates(null, null)).not.toThrow();
    expect(fields(() => checkCoordinates(40.2, null))).toEqual(['lat', 'lng']);
  });
});

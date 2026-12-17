import assert from 'node:assert/strict';
import { test } from 'node:test';
import { announcementWindow, checkMarketException, checkMarketRule, checkPhotoRights, checkSource, clockMinutes, dayLabel, isPhone } from './rules.ts';

test('source needs text and a past-or-today check day', () => {
  assert.equal(checkSource('', '2026-12-08', '2026-12-08'), 'SOURCE_REQUIRED');
  assert.equal(checkSource('Zabıta yazısı', '', '2026-12-08'), 'SOURCE_DATE_INVALID');
  assert.equal(checkSource('Zabıta yazısı', '2026-12-09', '2026-12-08'), 'SOURCE_DATE_FUTURE');
  assert.equal(checkSource('Zabıta yazısı', '2026-12-08', '2026-12-08'), null);
});

test('clock parsing accepts 24:00 only as the end of day', () => {
  assert.equal(clockMinutes('08:30'), 510);
  assert.equal(clockMinutes('24:00'), 1440);
  assert.equal(clockMinutes('24:30'), null);
  assert.equal(clockMinutes('8:30'), null);
  assert.equal(clockMinutes('12:60'), null);
});

test('market rule: closes after opens, range in order', () => {
  const ok = { opensAt: '08:00', closesAt: '18:00', activeFrom: '2026-01-01', activeTo: '' };
  assert.equal(checkMarketRule(ok), null);
  assert.equal(checkMarketRule({ ...ok, closesAt: '24:00' }), null);
  assert.equal(checkMarketRule({ ...ok, closesAt: '07:00' }), 'CLOSES_BEFORE_OPENS');
  assert.equal(checkMarketRule({ ...ok, opensAt: '24:00' }), 'CLOCK_INVALID');
  assert.equal(checkMarketRule({ ...ok, activeTo: '2025-12-31' }), 'RANGE_INVALID');
  assert.equal(checkMarketRule({ ...ok, activeFrom: '' }), 'DATE_INVALID');
});

test('market exception: moved needs an address, time change needs both times', () => {
  const base = { date: '2026-12-15', type: 'CANCELLED', note: 'Bayram', movedAddress: '', newOpensAt: '', newClosesAt: '' };
  assert.equal(checkMarketException(base), null);
  assert.equal(checkMarketException({ ...base, note: 'x' }), 'TEXT_REQUIRED');
  assert.equal(checkMarketException({ ...base, type: 'MOVED' }), 'MOVED_ADDRESS_REQUIRED');
  assert.equal(checkMarketException({ ...base, type: 'TIME_CHANGED', newOpensAt: '08:00' }), 'TIME_CHANGE_REQUIRED');
  assert.equal(checkMarketException({ ...base, type: 'TIME_CHANGED', newOpensAt: '13:00', newClosesAt: '08:00' }), 'CLOSES_BEFORE_OPENS');
});

test('announcement window uses Istanbul time and an optional end', () => {
  assert.deepEqual(announcementWindow('2026-12-08', '09:00', '', ''), { startsAt: '2026-12-08T09:00:00+03:00', endsAt: null });
  assert.deepEqual(announcementWindow('2026-12-08', '09:00', '2026-12-10', ''), { startsAt: '2026-12-08T09:00:00+03:00', endsAt: '2026-12-10T23:59:00+03:00' });
  assert.deepEqual(announcementWindow('2026-12-08', '09:00', '2026-12-07', '10:00'), { problem: 'RANGE_INVALID' });
  assert.deepEqual(announcementWindow('', '09:00', '', ''), { problem: 'DATE_INVALID' });
});

test('photo rights depend on the licence', () => {
  const base = { photographer: 'Ayşe', license: 'OWN_WORK', licenseNote: '', sourceUrl: '' };
  assert.equal(checkPhotoRights(base), null);
  assert.equal(checkPhotoRights({ ...base, photographer: '' }), 'PHOTOGRAPHER_REQUIRED');
  assert.equal(checkPhotoRights({ ...base, license: 'CONTEST_CONSENT' }), 'LICENSE_NOTE_REQUIRED');
  assert.equal(checkPhotoRights({ ...base, license: 'CC_BY' }), 'SOURCE_URL_REQUIRED');
  assert.equal(checkPhotoRights({ ...base, license: 'CC_BY', sourceUrl: 'https://x.org/a' }), null);
});

test('phones allow short numbers and formatting only', () => {
  assert.ok(isPhone('112'));
  assert.ok(isPhone('0224 000 00 01'));
  assert.ok(!isPhone('ab'));
  assert.ok(!isPhone('0224-abc'));
});

test('day label', () => {
  assert.equal(dayLabel('2026-12-08'), '08.12.2026');
  assert.equal(dayLabel(null), '—');
});

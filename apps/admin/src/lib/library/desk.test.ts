import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bulkNames, daySummary, libraryCheckIn, parseRules, type LibraryReservation } from './desk.ts';

const r = (o: Partial<LibraryReservation>): LibraryReservation => ({
  id: '0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b',
  status: 'BOOKED',
  code: 'ACD347',
  startsAt: '2026-12-17T07:00:00.000Z',
  endsAt: '2026-12-17T09:00:00.000Z',
  resource: { name: 'Masa 1', zone: null },
  citizen: { fullName: null },
  checkedInAt: null,
  ...o,
});

test('check-in: QR as is, spoken code → QR payload, appointment QR refused', () => {
  const rows = [r({}), r({ id: 'x', code: 'ZZZ999', status: 'CHECKED_IN' })];
  assert.deepEqual(libraryCheckIn('KESTELIM:LIB:1:abc:ACD347', rows), { qrPayload: 'KESTELIM:LIB:1:abc:ACD347' });
  assert.deepEqual(libraryCheckIn(' acd 347 ', rows), { qrPayload: 'KESTELIM:LIB:1:0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b:ACD347' });
  assert.deepEqual(libraryCheckIn('ZZZ999', rows), { error: 'NO_MATCH' }, 'already inside');
  assert.deepEqual(libraryCheckIn('KESTELIM:APPT:1:a:b', rows), { error: 'APPOINTMENT_QR' });
  assert.deepEqual(libraryCheckIn('  ', rows), { error: 'EMPTY' });
});

test('day summary counts by status', () => {
  assert.deepEqual(daySummary([r({}), r({ status: 'CHECKED_IN' }), r({ status: 'RELEASED_NO_SHOW' })]), { total: 3, waiting: 1, inside: 1, done: 0, released: 1, cancelled: 0 });
});

test('bulk desk names', () => {
  assert.deepEqual(bulkNames('Masa', 1, 3), ['Masa 1', 'Masa 2', 'Masa 3']);
  assert.deepEqual(bulkNames('Masa', 8, 10), ['Masa 08', 'Masa 09', 'Masa 10']);
  assert.equal(bulkNames('', 1, 3), null);
  assert.equal(bulkNames('Masa', 3, 1), null);
  assert.equal(bulkNames('Masa', 1, 201), null);
});

const base = { open: '09:00', close: '24:00', slotGranularityMin: '30', maxBlockMinutes: '180', maxMinutesPerDay: '360', bookAheadDays: '1', checkinEarlyMinutes: '5', checkinGraceMinutes: '15', noShowLimit: '3', noShowWindowDays: '30', noShowBlockDays: '7' };

test('rules: API limits, open < close, block ≥ granularity, exam periods', () => {
  const ok = parseRules(base, [{ from: '2027-01-04', to: '2027-01-22', maxMinutesPerDay: '240', maxBlockMinutes: '' }, { from: '', to: '', maxMinutesPerDay: '', maxBlockMinutes: '' }]);
  assert.ok('rules' in ok);
  assert.equal(ok.rules.openMinute, 540);
  assert.equal(ok.rules.closeMinute, 1440);
  assert.deepEqual(ok.rules.examPeriods, [{ from: '2027-01-04', to: '2027-01-22', maxMinutesPerDay: 240 }]);
  assert.deepEqual(parseRules({ ...base, close: '08:00', slotGranularityMin: '20', checkinGraceMinutes: '0' }, []), { problems: ['HOURS', 'GRANULARITY', 'checkinGraceMinutes'] });
  assert.deepEqual(parseRules({ ...base, slotGranularityMin: '60', maxBlockMinutes: '30' }, []), { problems: ['BLOCK_TOO_SHORT'] });
  assert.deepEqual(parseRules(base, [{ from: '2027-01-22', to: '2027-01-04', maxMinutesPerDay: '', maxBlockMinutes: '' }]), { problems: ['EXAM'] });
});

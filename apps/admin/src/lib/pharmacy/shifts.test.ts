import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, checkShift, istanbulParts, istanbulToIso, parseCoordinate, parsePhones, shiftRange, todayIstanbul } from './shifts.ts';

test('Istanbul wall clock ↔ explicit-offset timestamps', () => {
  assert.equal(istanbulToIso('2026-12-08', '18:30'), '2026-12-08T18:30:00+03:00');
  assert.equal(istanbulToIso('2026-12-08', '8:30'), null);
  assert.equal(istanbulToIso('08.12.2026', '18:30'), null);
  assert.deepEqual(istanbulParts('2026-12-08T21:15:00.000Z'), { date: '2026-12-09', time: '00:15' });
});

test('"today" switches at Istanbul midnight, not UTC midnight', () => {
  assert.equal(todayIstanbul(new Date('2026-12-08T20:59:00Z')), '2026-12-08');
  assert.equal(todayIstanbul(new Date('2026-12-08T21:00:00Z')), '2026-12-09');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('shift checks mirror the API: end after start, at most 48 hours', () => {
  const s = '2026-12-08T18:30:00+03:00';
  assert.equal(checkShift(s, '2026-12-09T08:30:00+03:00'), null);
  assert.equal(checkShift(s, s), 'END_BEFORE_START');
  assert.equal(checkShift(s, '2026-12-10T18:31:00+03:00'), 'TOO_LONG');
  assert.equal(checkShift(s, '2026-12-10T18:30:00+03:00'), null);
  assert.equal(checkShift(null, s), 'INCOMPLETE');
});

test('shift range shows the next day only when it crosses midnight', () => {
  assert.equal(shiftRange('2026-12-08T15:30:00Z', '2026-12-09T05:30:00Z'), '08.12 18:30 → 09.12 08:30');
  assert.equal(shiftRange('2026-12-08T06:00:00Z', '2026-12-08T15:00:00Z'), '08.12 09:00 → 18:00');
});

test('phones: one per line or comma, trimmed, no duplicates', () => {
  assert.deepEqual(parsePhones(' 0224 000 00 00 ,\n0224  000 00 01\n\n0224 000 00 00'), ['0224 000 00 00', '0224 000 00 01']);
  assert.deepEqual(parsePhones('  '), []);
});

test('coordinates: optional, comma decimal accepted, out of range rejected', () => {
  assert.equal(parseCoordinate('', 90), null);
  assert.equal(parseCoordinate('40,2', 90), 40.2);
  assert.ok(Number.isNaN(parseCoordinate('91', 90)));
  assert.ok(Number.isNaN(parseCoordinate('abc', 180)));
});

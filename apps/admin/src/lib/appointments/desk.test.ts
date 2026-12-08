import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canMarkNoShow, checkInRequest, daySummary, normalizeCode, type DeskAppointment } from './desk.ts';

const row = (o: Partial<DeskAppointment>): DeskAppointment => ({
  id: 'a1',
  status: 'BOOKED',
  code: 'K7M2QX',
  channel: 'APP',
  startsAt: '2026-12-08T07:00:00.000Z',
  endsAt: '2026-12-08T07:15:00.000Z',
  service: { id: 's1', name: '[ÖRNEK] Hizmet' },
  citizen: { fullName: '[ÖRNEK] Vatandaş', phone: '+905550000000' },
  note: null,
  completedAt: null,
  ...o,
});

test('scanned QR payload goes to the API unchanged', () => {
  assert.deepEqual(checkInRequest(' KESTELIM:APPT:1:a1:K7M2QX ', []), { qrPayload: 'KESTELIM:APPT:1:a1:K7M2QX' });
});

test('a typed code is matched to today’s booked appointment, case and spaces ignored', () => {
  const rows = [row({}), row({ id: 'a2', code: 'ZZZZZZ', status: 'COMPLETED' })];
  assert.deepEqual(checkInRequest('k7m 2qx', rows), { appointmentId: 'a1', code: 'K7M2QX' });
  assert.deepEqual(checkInRequest('ZZZZZZ', rows), { error: 'NO_MATCH' }, 'already completed is not a match');
  assert.deepEqual(checkInRequest('   ', rows), { error: 'EMPTY' });
});

test('"gelmedi" only once the appointment has started', () => {
  const r = row({});
  assert.equal(canMarkNoShow(r, new Date('2026-12-08T06:59:00Z')), false);
  assert.equal(canMarkNoShow(r, new Date('2026-12-08T07:00:00Z')), true);
  assert.equal(canMarkNoShow(row({ status: 'COMPLETED' }), new Date('2026-12-08T09:00:00Z')), false);
});

test('day summary counts by status', () => {
  const rows = [row({}), row({ status: 'COMPLETED' }), row({ status: 'NO_SHOW' }), row({ status: 'CANCELLED_BY_USER' }), row({ status: 'CANCELLED_BY_UNIT' })];
  assert.deepEqual(daySummary(rows), { total: 5, waiting: 1, done: 1, noShow: 1, cancelled: 2 });
  assert.equal(normalizeCode('ab-c d'), 'ABCD');
});

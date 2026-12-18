import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkEventEdit, checkNewEvent, eventCheckIn, eventPhase, isChangeable, registrationSummary, seatsTaken, sortRegistrations, type EventRegistration, attendanceRate, statusCounts } from './events.ts';

const NOW = Date.parse('2026-12-18T09:00:00Z');
const base = { status: 'ACTIVE' as const, startsAt: '2026-12-20T10:00:00Z', endsAt: '2026-12-20T12:00:00Z', registrationOpensAt: null, seatsLeft: 3, waitlistCapacity: 10, waitlistLength: 0 };

test('phase follows status, time, registration window and seats', () => {
  assert.equal(eventPhase(base, NOW), 'OPEN');
  assert.equal(eventPhase({ ...base, status: 'CANCELLED' }, NOW), 'CANCELLED');
  assert.equal(eventPhase({ ...base, registrationOpensAt: '2026-12-19T00:00:00Z' }, NOW), 'NOT_YET_OPEN');
  assert.equal(eventPhase({ ...base, seatsLeft: 0, waitlistLength: 10 }, NOW), 'FULL');
  assert.equal(eventPhase({ ...base, seatsLeft: 0, waitlistLength: 2 }, NOW), 'OPEN');
  assert.equal(eventPhase(base, Date.parse('2026-12-20T11:00:00Z')), 'ONGOING');
  assert.equal(eventPhase(base, Date.parse('2026-12-20T12:00:00Z')), 'ENDED');
  assert.equal(isChangeable('ENDED'), false);
  assert.equal(isChangeable('ONGOING'), true);
});

test('new event limits match the API', () => {
  const ok = { title: 'Masal saati', startsAt: '2026-12-20T10:00:00+03:00', endsAt: '2026-12-20T11:00:00+03:00', capacity: '20', waitlistCapacity: '', maxSeats: '', opensAt: null };
  assert.equal(checkNewEvent(ok, NOW), null);
  assert.equal(checkNewEvent({ ...ok, title: 'ab' }, NOW), 'TITLE');
  assert.equal(checkNewEvent({ ...ok, startsAt: null }, NOW), 'START');
  assert.equal(checkNewEvent({ ...ok, startsAt: '2026-12-17T10:00:00+03:00' }, NOW), 'START_PAST');
  assert.equal(checkNewEvent({ ...ok, endsAt: '2026-12-20T09:00:00+03:00' }, NOW), 'END_ORDER');
  assert.equal(checkNewEvent({ ...ok, endsAt: '2026-12-20T23:00:00+03:00' }, NOW), 'TOO_LONG');
  assert.equal(checkNewEvent({ ...ok, capacity: '0' }, NOW), 'CAPACITY');
  assert.equal(checkNewEvent({ ...ok, capacity: '2,5' }, NOW), 'CAPACITY');
  assert.equal(checkNewEvent({ ...ok, waitlistCapacity: '501' }, NOW), 'WAITLIST');
  assert.equal(checkNewEvent({ ...ok, maxSeats: '7' }, NOW), 'MAX_SEATS');
  assert.equal(checkNewEvent({ ...ok, opensAt: '2026-12-20T10:00:00+03:00' }, NOW), 'OPENS_ORDER');
});

test('capacity edit never drops below seats already given', () => {
  assert.equal(seatsTaken({ capacity: 20, seatsLeft: 5 }), 15);
  assert.equal(checkEventEdit({ title: 'Masal saati', capacity: '14', waitlistCapacity: '10' }, 15), 'CAPACITY_BELOW_TAKEN');
  assert.equal(checkEventEdit({ title: 'Masal saati', capacity: '15', waitlistCapacity: '0' }, 15), null);
});

const reg = (over: Partial<EventRegistration>): EventRegistration => ({ id: '0190a1b2-0000-7000-8000-000000000001', status: 'REGISTERED', seats: 1, code: 'AB12CD', citizen: { fullName: null }, createdAt: '2026-12-18T08:00:00Z', promotedAt: null, checkedInAt: null, ...over });

test('door check-in: QR passes, read-out code is matched, other QR kinds are refused', () => {
  const regs = [reg({}), reg({ id: 'x2', code: 'ZZ99ZZ', status: 'ATTENDED' }), reg({ id: 'x3', code: 'WW11WW', status: 'WAITLISTED' })];
  assert.deepEqual(eventCheckIn('KESTELIM:LEV:1:abc:XYZ123', regs), { qrPayload: 'KESTELIM:LEV:1:abc:XYZ123' });
  assert.deepEqual(eventCheckIn('KESTELIM:LIB:1:abc:XYZ123', regs), { error: 'WRONG_QR' });
  assert.deepEqual(eventCheckIn(' ab-12 cd ', regs), { qrPayload: 'KESTELIM:LEV:1:0190a1b2-0000-7000-8000-000000000001:AB12CD' });
  assert.deepEqual(eventCheckIn('ZZ99ZZ', regs), { error: 'ALREADY_IN' });
  assert.deepEqual(eventCheckIn('WW11WW', regs), { error: 'NO_MATCH' });
  assert.deepEqual(eventCheckIn('  ', regs), { error: 'EMPTY' });
});

test('summary counts seats, not people; waiting list keeps arrival order', () => {
  const regs = [reg({ seats: 2 }), reg({ id: 'b', status: 'ATTENDED', seats: 3 }), reg({ id: 'c', status: 'WAITLISTED', createdAt: '2026-12-18T09:00:00Z' }), reg({ id: 'd', status: 'WAITLISTED', createdAt: '2026-12-18T08:30:00Z' })];
  assert.deepEqual(registrationSummary(regs), { registeredSeats: 5, attendedSeats: 3, waitingPeople: 2 });
  assert.deepEqual(sortRegistrations(regs).map((r) => r.id), ['0190a1b2-0000-7000-8000-000000000001', 'b', 'd', 'c']);
});

test('statusCounts: fixed reading order, only present statuses, unknown ones kept at the end', () => {
  const rows = statusCounts({ WAITLISTED: { registrations: 1, seats: 2 }, REGISTERED: { registrations: 3, seats: 4 }, NO_SHOW: { registrations: 1, seats: 1 }, ...({ LATE: { registrations: 1, seats: 1 } } as object) });
  assert.deepEqual(rows.map((r) => r.status), ['REGISTERED', 'NO_SHOW', 'WAITLISTED', 'LATE']);
  assert.deepEqual(rows[0], { status: 'REGISTERED', registrations: 3, seats: 4 });
  assert.deepEqual(statusCounts({}), []);
});

test('attendanceRate: seats that came among came + did not come; null before any outcome', () => {
  assert.equal(attendanceRate({ ATTENDED: { registrations: 3, seats: 6 }, NO_SHOW: { registrations: 1, seats: 2 } }), 75);
  assert.equal(attendanceRate({ REGISTERED: { registrations: 3, seats: 3 } }), null);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatDateTime, istanbulDayBound } from '../format.ts';
import { assignableRoles, canManage, needsUnits, staffBadges, staffPatch } from './rules.ts';

test('role ceiling (K-030): ADMIN gives only non-admin roles, SUPER_ADMIN any, others none', () => {
  assert.deepEqual(assignableRoles('ADMIN'), ['STAFF', 'UNIT_MANAGER', 'CONTENT_EDITOR', 'LIBRARY_STAFF']);
  assert.ok(assignableRoles('SUPER_ADMIN').includes('ADMIN'));
  assert.deepEqual(assignableRoles('UNIT_MANAGER'), []);
});

test('ADMIN cannot manage administrators; nobody manages themselves', () => {
  assert.equal(canManage('ADMIN', 'me', { id: 'x', role: 'STAFF' }), true);
  assert.equal(canManage('ADMIN', 'me', { id: 'x', role: 'ADMIN' }), false);
  assert.equal(canManage('ADMIN', 'me', { id: 'x', role: 'SUPER_ADMIN' }), false);
  assert.equal(canManage('SUPER_ADMIN', 'me', { id: 'x', role: 'ADMIN' }), true);
  assert.equal(canManage('SUPER_ADMIN', 'me', { id: 'me', role: 'SUPER_ADMIN' }), false);
});

test('unit-scoped roles need units', () => {
  assert.equal(needsUnits('STAFF'), true);
  assert.equal(needsUnits('LIBRARY_STAFF'), true);
  assert.equal(needsUnits('CONTENT_EDITOR'), false);
  assert.equal(needsUnits('ADMIN'), false);
});

test('status badges: urgent first, "active" only when nothing is pending', () => {
  const base = { status: 'ACTIVE', locked: false, totpEnabled: true, mustChangePassword: false };
  assert.deepEqual(staffBadges(base).map((b) => b.key), ['active']);
  assert.deepEqual(
    staffBadges({ status: 'SUSPENDED', locked: true, totpEnabled: false, mustChangePassword: true }).map((b) => b.key),
    ['suspended', 'locked', 'no2fa', 'mustChange'],
  );
});

test('PATCH carries only changed fields; unit order does not count as a change', () => {
  const before = { fullName: 'Ayşe', role: 'STAFF', status: 'ACTIVE', unitIds: ['a', 'b'] };
  assert.deepEqual(staffPatch(before, { fullName: 'Ayşe ', role: 'STAFF', status: 'ACTIVE', unitIds: ['b', 'a'] }), {});
  assert.deepEqual(staffPatch(before, { fullName: 'Ayşe', role: 'UNIT_MANAGER', status: 'SUSPENDED', unitIds: ['a'] }), {
    role: 'UNIT_MANAGER',
    status: 'SUSPENDED',
    unitIds: ['a'],
  });
});

test('Istanbul day bounds and display', () => {
  assert.equal(istanbulDayBound('2026-12-08', 'start'), '2026-12-07T21:00:00.000Z');
  assert.equal(istanbulDayBound('2026-12-08', 'end'), '2026-12-08T21:00:00.000Z');
  assert.equal(istanbulDayBound('08.12.2026', 'start'), undefined);
  assert.equal(formatDateTime('2026-12-07T21:30:00.000Z'), '08.12.2026 00:30');
  assert.equal(formatDateTime(null), '—');
});

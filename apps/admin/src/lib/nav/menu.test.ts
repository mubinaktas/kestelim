import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activeKey, canAccess, canEditUnits, canManageAppointments, isUnitScoped, MENU, menuFor, ROLES } from './menu.ts';

const keys = (role: string) => menuFor(role, { includePlanned: true }).map((m) => m.key);

test('each role sees only the modules its API endpoints accept', () => {
  assert.deepEqual(keys('STAFF'), ['home', 'appointments', 'complaints', 'account']);
  assert.deepEqual(keys('UNIT_MANAGER'), ['home', 'appointments', 'complaints', 'notifications', 'reports', 'account']);
  assert.deepEqual(keys('CONTENT_EDITOR'), ['home', 'notifications', 'appContent', 'pharmacies', 'markets', 'announcements', 'contacts', 'neighborhoods', 'gallery', 'events', 'poi', 'waste', 'outages', 'surveys', 'lostFound', 'account']);
  assert.deepEqual(keys('LIBRARY_STAFF'), ['home', 'library', 'reports', 'account']);
  assert.deepEqual(keys('ADMIN'), MENU.map((m) => m.key));
  assert.deepEqual(keys('SUPER_ADMIN'), MENU.map((m) => m.key));
});

test('staff and audit screens are for administrators only', () => {
  for (const role of ROLES) {
    const admin = role === 'ADMIN' || role === 'SUPER_ADMIN';
    assert.equal(canAccess(role, 'staff'), admin, role);
    assert.equal(canAccess(role, 'audit'), admin, role);
  }
});

test('unknown roles (citizen, typo) get no menu and no access', () => {
  assert.deepEqual(menuFor('CITIZEN'), []);
  assert.equal(canAccess('CITIZEN', 'home'), false);
  assert.equal(canAccess('admin', 'staff'), false);
});

test('planned screens stay hidden until their page exists', () => {
  assert.ok(menuFor('ADMIN').every((m) => m.ready));
  assert.ok(menuFor('ADMIN').length <= menuFor('ADMIN', { includePlanned: true }).length);
});

test('active entry is the longest matching prefix', () => {
  const items = menuFor('ADMIN', { includePlanned: true });
  assert.equal(activeKey('/', items), 'home');
  assert.equal(activeKey('/complaints/KST-2026-000123', items), 'complaints');
  assert.equal(activeKey('/content/pharmacies', items), 'pharmacies');
  assert.equal(activeKey('/complaintsx', items), null);
  assert.equal(activeKey('/account', items), 'account');
});

test('only administrators work across all units', () => {
  assert.equal(isUnitScoped('STAFF'), true);
  assert.equal(isUnitScoped('LIBRARY_STAFF'), true);
  assert.equal(isUnitScoped('ADMIN'), false);
  assert.equal(isUnitScoped('SUPER_ADMIN'), false);
});

test('appointment set-up: managers and administrators; units: administrators only', () => {
  assert.deepEqual(ROLES.filter(canManageAppointments), ['UNIT_MANAGER', 'ADMIN', 'SUPER_ADMIN']);
  assert.deepEqual(ROLES.filter(canEditUnits), ['ADMIN', 'SUPER_ADMIN']);
});

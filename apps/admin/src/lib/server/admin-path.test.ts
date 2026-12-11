import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adminApiPath } from './admin-path.ts';

test('staff endpoints pass through, segments encoded', () => {
  assert.equal(adminApiPath(['admin', 'staff']), 'admin/staff');
  assert.equal(adminApiPath(['admin', 'complaints', 'KST 1']), 'admin/complaints/KST%201');
});

test('auth endpoints, citizen endpoints and path tricks are refused', () => {
  assert.equal(adminApiPath(['admin', 'auth', 'refresh']), null);
  assert.equal(adminApiPath(['me']), null);
  assert.equal(adminApiPath(['admin']), null);
  assert.equal(adminApiPath(['admin', '..', 'me']), null);
  assert.equal(adminApiPath(['admin', 'a/b']), null);
  assert.equal(adminApiPath(['admin', '']), null);
});

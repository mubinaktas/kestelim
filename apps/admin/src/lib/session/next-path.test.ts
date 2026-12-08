import assert from 'node:assert/strict';
import { test } from 'node:test';
import { safeNextPath } from './next-path.ts';

test('same-site paths are kept', () => {
  assert.equal(safeNextPath('/complaints?status=OPEN'), '/complaints?status=OPEN');
  assert.equal(safeNextPath(['/staff', '/x']), '/staff');
});

test('other sites and odd values fall back to the home page', () => {
  for (const bad of ['//evil.example', '/\\evil.example', 'https://evil.example', 'javascript:alert(1)', '', null, undefined, '/x\n/y']) {
    assert.equal(safeNextPath(bad), '/', String(bad));
  }
});

test('never loops back into the login flow or the panel server routes', () => {
  assert.equal(safeNextPath('/login?next=/'), '/');
  assert.equal(safeNextPath('/bff/auth/logout'), '/');
});

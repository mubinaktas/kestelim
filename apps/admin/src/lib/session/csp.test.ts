import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contentSecurityPolicy, newNonce } from './csp.ts';

test('scripts need the nonce; nothing may frame the panel or change its base', () => {
  const csp = contentSecurityPolicy('abc', true);
  const script = csp.split('; ').find((d) => d.startsWith('script-src'))!;
  assert.equal(script, "script-src 'self' 'nonce-abc' 'strict-dynamic'");
  for (const d of ["object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'", "form-action 'self'", "connect-src 'self'", 'upgrade-insecure-requests']) assert.ok(csp.split('; ').includes(d), d);
  assert.ok(!csp.includes(' http:'));
});

test('a nonce is long and never the same', () => {
  const all = new Set(Array.from({ length: 200 }, newNonce));
  assert.equal(all.size, 200);
  for (const n of all) assert.match(n, /^[A-Za-z0-9+/]{22}==$/);
});

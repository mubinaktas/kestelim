import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { clearedSessionCookies, cookieName, sessionCookies, useSecureCookies } from './cookies.ts';
import { isCsrfSafe, newCsrfToken } from './csrf.ts';
import { createSingleFlight } from './single-flight.ts';

describe('session cookies', () => {
  const pair = {
    accessToken: 'a',
    accessTokenExpiresIn: 600,
    refreshToken: 'r',
    refreshTokenExpiresAt: '2026-12-08T20:00:00.000Z',
  };
  const now = new Date('2026-12-08T08:00:00.000Z');

  test('tokens are httpOnly, SameSite=Strict, host-only over HTTPS', () => {
    const [access, refresh] = sessionCookies(pair, true, now);
    assert.equal(access.name, '__Host-kt_at');
    assert.equal(refresh.name, '__Host-kt_rt');
    for (const c of [access, refresh]) {
      assert.equal(c.options.httpOnly, true);
      assert.equal(c.options.secure, true);
      assert.equal(c.options.sameSite, 'strict');
      assert.equal(c.options.path, '/');
    }
  });

  test('access cookie dies before the token; refresh cookie at the token expiry', () => {
    const [access, refresh] = sessionCookies(pair, true, now);
    assert.equal(access.options.maxAge, 570);
    assert.equal(refresh.options.maxAge, 12 * 3600);
  });

  test('access cookie never outlives the refresh token', () => {
    const [access] = sessionCookies({ ...pair, refreshTokenExpiresAt: '2026-12-08T08:01:00.000Z' }, true, now);
    assert.equal(access.options.maxAge, 60);
  });

  test('plain HTTP (development) drops the __Host- prefix and Secure flag', () => {
    const [access] = sessionCookies(pair, false, now);
    assert.equal(access.name, 'kt_at');
    assert.equal(access.options.secure, false);
  });

  test('logout clears access, refresh and challenge cookies', () => {
    const cleared = clearedSessionCookies(true);
    assert.deepEqual(
      cleared.map((c) => [c.name, c.value, c.options.maxAge]),
      [
        ['__Host-kt_at', '', 0],
        ['__Host-kt_rt', '', 0],
        ['__Host-kt_ch', '', 0],
      ],
    );
  });

  test('only the CSRF cookie is readable by scripts', () => {
    assert.equal(cookieName('csrf', true), '__Host-kt_csrf');
  });

  test('secure cookies in production unless explicitly disabled', () => {
    assert.equal(useSecureCookies({ NODE_ENV: 'production' }), true);
    assert.equal(useSecureCookies({ NODE_ENV: 'development' }), false);
    assert.equal(useSecureCookies({ NODE_ENV: 'production', ADMIN_INSECURE_COOKIES: 'true' }), false);
  });
});

describe('CSRF', () => {
  const token = newCsrfToken();
  const base = { method: 'POST', headerToken: token, cookieToken: token, origin: 'https://panel.test', selfOrigin: 'https://panel.test' };

  test('tokens are long and random', () => {
    assert.ok(token.length >= 43);
    assert.notEqual(token, newCsrfToken());
  });

  test('same-origin POST with matching header and cookie passes', () => {
    assert.equal(isCsrfSafe(base), true);
  });

  test('missing or different header fails', () => {
    assert.equal(isCsrfSafe({ ...base, headerToken: null }), false);
    assert.equal(isCsrfSafe({ ...base, headerToken: newCsrfToken() }), false);
    assert.equal(isCsrfSafe({ ...base, cookieToken: undefined }), false);
  });

  test('foreign origin fails even with a token', () => {
    assert.equal(isCsrfSafe({ ...base, origin: 'https://evil.test' }), false);
  });

  test('reads (GET) do not need a token', () => {
    assert.equal(isCsrfSafe({ ...base, method: 'GET', headerToken: null, origin: 'https://evil.test' }), true);
  });

  test('DELETE and PATCH are protected too', () => {
    assert.equal(isCsrfSafe({ ...base, method: 'DELETE', headerToken: 'x' }), false);
    assert.equal(isCsrfSafe({ ...base, method: 'PATCH', headerToken: 'x' }), false);
  });
});

describe('refresh single-flight', () => {
  test('parallel requests with the same refresh token make ONE call', async () => {
    let calls = 0;
    const once = createSingleFlight(async (key: string) => {
      calls++;
      await new Promise((r) => setTimeout(r, 10));
      return `new-for-${key}`;
    });
    const results = await Promise.all([once('rt1'), once('rt1'), once('rt1')]);
    assert.equal(calls, 1);
    assert.deepEqual(results, ['new-for-rt1', 'new-for-rt1', 'new-for-rt1']);
  });

  test('a late request within the grace period reuses the answer instead of replaying the old token', async () => {
    let calls = 0;
    let clock = 0;
    const once = createSingleFlight(async () => ++calls, { graceMs: 1000, now: () => clock });
    await once('rt');
    clock = 900;
    assert.equal(await once('rt'), 1);
    clock = 2000;
    assert.equal(await once('rt'), 2);
  });

  test('a failure is not cached', async () => {
    let calls = 0;
    const once = createSingleFlight(async () => {
      calls++;
      throw new Error('down');
    });
    await assert.rejects(once('rt'));
    await assert.rejects(once('rt'));
    assert.equal(calls, 2);
  });
});

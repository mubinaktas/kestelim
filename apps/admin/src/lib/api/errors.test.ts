import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tr } from '../../messages/tr.ts';
import { errorMessage, isApiError, passwordViolations } from './errors.ts';

test('known codes get the panel’s own Turkish text, not the API message', () => {
  assert.equal(errorMessage({ code: 'INVALID_CREDENTIALS', message: 'x' }), tr.errors.invalidCredentials);
  assert.equal(errorMessage({ code: 'TOTP_INVALID' }), tr.errors.totpInvalid);
  assert.equal(errorMessage({ code: 'CHALLENGE_INVALID' }), tr.errors.challengeExpired);
  assert.equal(errorMessage({ code: 'REFRESH_REUSED' }), tr.errors.sessionExpired);
});

test('lock message shows the unlock time in Istanbul time', () => {
  const msg = errorMessage({ code: 'STAFF_ACCOUNT_LOCKED', details: { lockedUntil: '2026-12-08T07:15:00.000Z' } });
  assert.match(msg, /10:15/);
  assert.equal(errorMessage({ code: 'STAFF_ACCOUNT_LOCKED' }), tr.errors.locked);
});

test('unknown codes fall back to the API message, then to a generic text', () => {
  assert.equal(errorMessage({ code: 'SOMETHING_NEW', message: 'Yeni hata' }), 'Yeni hata');
  assert.equal(errorMessage({ code: 'SOMETHING_NEW' }), tr.errors.generic);
  assert.equal(errorMessage(null), tr.errors.generic);
});

test('password policy violations are listed in Turkish', () => {
  const v = passwordViolations({ code: 'PASSWORD_POLICY', details: { violations: ['TOO_SHORT', 'COMMON', 'NEW_RULE'] } });
  assert.deepEqual(v, [tr.errors.passwordViolations.TOO_SHORT, tr.errors.passwordViolations.COMMON, 'NEW_RULE']);
  assert.deepEqual(passwordViolations({ code: 'X' }), []);
});

test('isApiError recognises the error shape', () => {
  assert.equal(isApiError({ code: 'X' }), true);
  assert.equal(isApiError({ message: 'x' }), false);
  assert.equal(isApiError(null), false);
});

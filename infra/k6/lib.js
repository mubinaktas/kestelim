// Shared helpers for the KESTELİM k6 scenarios (docs/YUK-TESTI.md).
import crypto from 'k6/crypto';
import encoding from 'k6/encoding';

export const BASE_URL = (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
export const API = `${BASE_URL}/api/v1`;

/** Deterministic ids created by seed-loadtest.sql. */
export const SERVICE_ID = '00000000-0000-4000-8000-00000000b001';
export const CONTESTED_SLOT_ID = '00000000-0000-4000-8000-00000000c001';
export function loadTestUserId(n) {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

/**
 * Signs a citizen access token (HS256) for a seeded load-test user. Needs JWT_ACCESS_SECRET of the
 * *local* API under test — never point this at an environment whose secret you would have to copy.
 */
export function citizenToken(userId) {
  const secret = __ENV.JWT_ACCESS_SECRET;
  if (!secret) throw new Error('JWT_ACCESS_SECRET is required for authenticated scenarios');
  const now = Math.floor(Date.now() / 1000);
  const header = encoding.b64encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }), 'rawurl');
  const payload = encoding.b64encode(JSON.stringify({ sub: userId, role: 'CITIZEN', typ: 'citizen', iss: 'kestelim-api', iat: now, exp: now + 900 }), 'rawurl');
  const sig = crypto.hmac('sha256', secret, `${header}.${payload}`, 'base64rawurl');
  return `${header}.${payload}.${sig}`;
}

export function uuidish() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

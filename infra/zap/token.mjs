// Signs a short-lived access token for a [ZAP] fixture user (seed-zap.sql), the same shape the API
// issues (HS256, iss kestelim-api). Needs JWT_ACCESS_SECRET of the *local* API under scan.
//   node infra/zap/token.mjs citizen|admin
import { createHmac } from 'node:crypto';

const USERS = {
  citizen: { sub: '00000000-0000-4000-8000-0000000a0001', role: 'CITIZEN', typ: 'citizen' },
  admin: { sub: '00000000-0000-4000-8000-0000000a0002', role: 'ADMIN', typ: 'staff' },
};

const who = process.argv[2];
const secret = process.env.JWT_ACCESS_SECRET;
if (!USERS[who]) throw new Error('usage: token.mjs citizen|admin');
if (!secret) throw new Error('JWT_ACCESS_SECRET is required');

const b64 = (v) => Buffer.from(JSON.stringify(v)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
// Active scans run long; 4 h keeps the token valid for the whole run (local API only).
const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ ...USERS[who], iss: 'kestelim-api', iat: now, exp: now + 4 * 3600 })}`;
process.stdout.write(`${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`);

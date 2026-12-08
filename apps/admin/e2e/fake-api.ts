import { randomBytes } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { totp } from './totp.ts';

/**
 * In-memory stand-in for the staff auth endpoints of apps/api (docs/API.md "Panel girişi", K-030), shaped
 * after packages/api-contract/openapi.json. Enough behaviour to drive the panel end to end: challenge,
 * one-time TOTP steps, recovery codes, refresh rotation with reuse detection, forced password change.
 */
export type FakeStaff = {
  id: string;
  email: string;
  fullName: string | null;
  role: string;
  unitIds: string[];
  password: string;
  totpSecret: string | null;
  totpEnabled: boolean;
  usedSteps: Set<string>;
  recoveryCodes: string[];
  mustChangePassword: boolean;
  /** `[ÖRNEK]` units returned by GET /admin/units (scope filtering as in the API). */
  units: Array<{ id: string; name: string }>;
};

export type FakeStaffRow = {
  id: string;
  email: string | null;
  fullName: string | null;
  role: string;
  status: string;
  unitIds: string[];
  totpEnabled: boolean;
  mustChangePassword: boolean;
  locked: boolean;
  lastLoginAt: string | null;
};

export type FakeAudit = { id: string; actorId: string | null; action: string; entity: string; entityId: string | null; diff: unknown; ip: string | null; createdAt: string };

export type FakeApi = {
  url: string;
  staff: FakeStaff;
  /** Other panel accounts for /admin/staff (the signed-in one is added from `staff`). */
  others: FakeStaffRow[];
  audit: FakeAudit[];
  calls: Record<string, number>;
  /** Seconds the API reports for access tokens (the panel keeps the cookie 30 s shorter). */
  accessTokenExpiresIn: number;
  close(): Promise<void>;
};

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const token = () => randomBytes(24).toString('base64url');

export async function startFakeApi(initial: Partial<FakeStaff> = {}): Promise<FakeApi> {
  const staff: FakeStaff = {
    id: 'staff-1',
    email: 'personel@example.org',
    fullName: '[ÖRNEK] Deneme Personel',
    role: 'STAFF',
    unitIds: [],
    password: 'Gecici-Parola-2026!',
    totpSecret: null,
    totpEnabled: false,
    usedSteps: new Set(),
    recoveryCodes: [],
    mustChangePassword: true,
    units: [],
    ...initial,
  };
  const challenges = new Map<string, { expires: number }>();
  const access = new Map<string, { expires: number }>();
  const refresh = new Map<string, { family: string; used: boolean }>();
  const revokedFamilies = new Set<string>();
  const calls: Record<string, number> = {};

  const api: FakeApi = { url: '', staff, others: [], audit: [], calls, accessTokenExpiresIn: 600, close: async () => {} };
  let auditSeq = 1000;
  const record = (action: string, entityId: string, diff: unknown = {}) =>
    api.audit.unshift({ id: String(auditSeq++).padStart(8, '0'), actorId: staff.id, action, entity: 'user', entityId, diff, ip: '127.0.0.1', createdAt: new Date().toISOString() });
  const selfRow = (): FakeStaffRow => ({
    id: staff.id, email: staff.email, fullName: staff.fullName, role: staff.role, status: 'ACTIVE', unitIds: staff.unitIds,
    totpEnabled: staff.totpEnabled, mustChangePassword: staff.mustChangePassword, locked: false, lastLoginAt: null,
  });
  const ADMIN_GIVES = ['STAFF', 'UNIT_MANAGER', 'CONTENT_EDITOR', 'LIBRARY_STAFF'];
  const mayGive = (role: string) => staff.role === 'SUPER_ADMIN' || (staff.role === 'ADMIN' && ADMIN_GIVES.includes(role));
  const isAdmin = () => staff.role === 'ADMIN' || staff.role === 'SUPER_ADMIN';

  const issue = (family = token()) => {
    const at = token();
    const rt = token();
    access.set(at, { expires: Date.now() + api.accessTokenExpiresIn * 1000 });
    refresh.set(rt, { family, used: false });
    return {
      accessToken: at,
      accessTokenExpiresIn: api.accessTokenExpiresIn,
      refreshToken: rt,
      refreshTokenExpiresAt: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
    };
  };

  const checkCode = (code: unknown): boolean => {
    if (typeof code !== 'string' || !staff.totpSecret) return false;
    for (const offset of [-1, 0, 1]) {
      if (totp(staff.totpSecret, Date.now(), offset) === code) {
        const step = `${Math.floor(Date.now() / 30000) + offset}`;
        if (staff.usedSteps.has(step)) return false;
        staff.usedSteps.add(step);
        return true;
      }
    }
    return false;
  };

  const validChallenge = (t: unknown) => typeof t === 'string' && (challenges.get(t)?.expires ?? 0) > Date.now();

  const authed = (req: IncomingMessage) => {
    const h = req.headers.authorization ?? '';
    const at = h.startsWith('Bearer ') ? h.slice(7) : '';
    return (access.get(at)?.expires ?? 0) > Date.now();
  };

  const handler = async (req: IncomingMessage, res: ServerResponse) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
    const path = (req.url ?? '').replace(/\?.*$/, '').replace(/^\/api\/v1\//, '');
    calls[path] = (calls[path] ?? 0) + 1;
    const send = (status: number, data?: unknown) => {
      res.writeHead(status, data === undefined ? {} : { 'content-type': 'application/json' });
      res.end(data === undefined ? undefined : JSON.stringify(data));
    };
    const fail = (status: number, code: string, details?: unknown) => send(status, { code, message: code, requestId: 'req-test', details });

    const m = /^admin\/staff\/([^/]+)(?:\/(reset-password|reset-2fa|unlock))?$/.exec(path);
    if (m) {
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      if (!isAdmin()) return fail(403, 'FORBIDDEN');
      if (m[1] === staff.id) return fail(403, 'SELF_CHANGE_NOT_ALLOWED');
      const row = api.others.find((o) => o.id === m[1]);
      if (!row) return fail(404, 'NOT_FOUND');
      if (!mayGive(row.role)) return fail(403, 'ROLE_NOT_ALLOWED');
      if (req.method === 'PATCH' && !m[2]) {
        if (body.role && !mayGive(body.role)) return fail(403, 'ROLE_NOT_ALLOWED');
        Object.assign(row, body);
        record('STAFF_UPDATED', row.id, body);
        return send(200, row);
      }
      if (req.method === 'POST' && m[2] === 'reset-password') {
        row.mustChangePassword = true;
        record('STAFF_PASSWORD_RESET', row.id);
        return send(200, { temporaryPassword: 'Yeni-Gecici-' + randomBytes(6).toString('hex') });
      }
      if (req.method === 'POST' && m[2] === 'reset-2fa') {
        row.totpEnabled = false;
        record('STAFF_2FA_RESET', row.id);
        return send(200, row);
      }
      if (req.method === 'POST' && m[2] === 'unlock') {
        row.locked = false;
        record('STAFF_UNLOCKED', row.id);
        return send(200, row);
      }
    }

    switch (`${req.method} ${path}`) {
      case 'POST admin/auth/login': {
        if (body.email !== staff.email || body.password !== staff.password) return fail(401, 'INVALID_CREDENTIALS');
        const challengeToken = token();
        challenges.set(challengeToken, { expires: Date.now() + 300_000 });
        return send(200, { next: staff.totpEnabled ? 'TOTP_VERIFY' : 'TOTP_SETUP', challengeToken, challengeExpiresIn: 300 });
      }
      case 'POST admin/auth/totp/setup': {
        if (!validChallenge(body.challengeToken)) return fail(401, 'CHALLENGE_INVALID');
        if (staff.totpEnabled) return fail(409, 'TOTP_ALREADY_ENABLED');
        staff.totpSecret = Array.from(randomBytes(32), (b) => BASE32[b % 32]).join('');
        return send(200, { secret: staff.totpSecret, otpauthUrl: `otpauth://totp/KESTELIM:${staff.email}?secret=${staff.totpSecret}&issuer=KESTELIM` });
      }
      case 'POST admin/auth/totp/activate': {
        if (!validChallenge(body.challengeToken)) return fail(401, 'CHALLENGE_INVALID');
        if (!checkCode(body.code)) return fail(401, 'TOTP_INVALID');
        challenges.delete(body.challengeToken);
        staff.totpEnabled = true;
        staff.recoveryCodes = Array.from({ length: 10 }, () => `${randomBytes(3).toString('hex').slice(0, 5)}-${randomBytes(3).toString('hex').slice(0, 5)}`);
        return send(200, { ...issue(), recoveryCodes: [...staff.recoveryCodes] });
      }
      case 'POST admin/auth/totp/verify': {
        if (!validChallenge(body.challengeToken)) return fail(401, 'CHALLENGE_INVALID');
        if (body.recoveryCode !== undefined) {
          const i = staff.recoveryCodes.indexOf(body.recoveryCode);
          if (i < 0) return fail(401, 'TOTP_INVALID');
          staff.recoveryCodes.splice(i, 1);
          challenges.delete(body.challengeToken);
          return send(200, { ...issue(), recoveryCodesLeft: staff.recoveryCodes.length });
        }
        if (!checkCode(body.code)) return fail(401, 'TOTP_INVALID');
        challenges.delete(body.challengeToken);
        return send(200, issue());
      }
      case 'POST admin/auth/refresh': {
        const r = refresh.get(body.refreshToken);
        if (!r || revokedFamilies.has(r.family)) return fail(401, 'REFRESH_INVALID');
        if (r.used) {
          revokedFamilies.add(r.family);
          return fail(401, 'REFRESH_REUSED');
        }
        r.used = true;
        return send(200, issue(r.family));
      }
      case 'POST admin/auth/logout': {
        const r = refresh.get(body.refreshToken);
        if (r) revokedFamilies.add(r.family);
        return send(204);
      }
      case 'GET admin/auth/me': {
        if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
        const { id, email, fullName, role, unitIds, totpEnabled, mustChangePassword } = staff;
        return send(200, { id, email, fullName, role, unitIds, totpEnabled, mustChangePassword, recoveryCodesLeft: staff.recoveryCodes.length });
      }
      case 'GET admin/units': {
        if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
        const all = staff.role === 'ADMIN' || staff.role === 'SUPER_ADMIN';
        return send(200, staff.units.filter((u) => all || staff.unitIds.includes(u.id)));
      }
      case 'GET admin/staff': {
        if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
        if (!isAdmin()) return fail(403, 'FORBIDDEN');
        return send(200, [selfRow(), ...api.others]);
      }
      case 'POST admin/staff': {
        if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
        if (!isAdmin()) return fail(403, 'FORBIDDEN');
        if (!mayGive(body.role)) return fail(403, 'ROLE_NOT_ALLOWED');
        if (api.others.some((o) => o.email === body.email)) return fail(409, 'EMAIL_TAKEN');
        const row: FakeStaffRow = { id: `staff-${api.others.length + 2}`, email: body.email, fullName: body.fullName, role: body.role, status: 'ACTIVE', unitIds: body.unitIds, totpEnabled: false, mustChangePassword: true, locked: false, lastLoginAt: null };
        api.others.push(row);
        record('STAFF_CREATED', row.id, { role: row.role });
        return send(201, { ...row, temporaryPassword: 'Gecici-' + randomBytes(6).toString('hex') });
      }
      case 'GET admin/audit-logs': {
        if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
        if (!isAdmin()) return fail(403, 'FORBIDDEN');
        const q = new URL(req.url ?? '', 'http://x').searchParams;
        const limit = Number(q.get('limit') ?? 50);
        let rows = api.audit.filter((r) => (!q.get('actorId') || r.actorId === q.get('actorId')) && (!q.get('action') || r.action === q.get('action')));
        if (q.get('before')) rows = rows.filter((r) => r.id < q.get('before')!);
        const items = rows.slice(0, limit);
        return send(200, { items, nextBefore: items.length === limit ? items[items.length - 1].id : null });
      }
      case 'POST admin/auth/password': {
        if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
        if (body.currentPassword !== staff.password) return fail(401, 'INVALID_CREDENTIALS');
        if (typeof body.newPassword !== 'string' || body.newPassword.length < 12) return fail(400, 'PASSWORD_POLICY', { violations: ['TOO_SHORT'] });
        if (body.newPassword === staff.password) return fail(400, 'PASSWORD_POLICY', { violations: ['SAME_AS_CURRENT'] });
        staff.password = body.newPassword;
        staff.mustChangePassword = false;
        access.clear();
        for (const r of refresh.values()) revokedFamilies.add(r.family);
        return send(204);
      }
      default:
        return fail(404, 'NOT_FOUND');
    }
  };

  const server: Server = createServer((req, res) => {
    handler(req, res).catch(() => {
      res.writeHead(500);
      res.end();
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  api.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  api.close = () => new Promise((resolve) => server.close(() => resolve()));
  return api;
}

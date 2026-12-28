import { randomBytes } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { handleContent, newContentState, type ContentState } from './fake-content.ts';
import { type AppContentState, handleAppContent, newAppContentState } from './fake-app-content.ts';
import { handleFaz4, newFaz4State, type Faz4State } from './fake-faz4.ts';
import { handleLostFound, newLostFoundState, type LostFoundState } from './fake-lost-found.ts';
import { handleNotifications, newNotificationState, type NotificationState } from './fake-notifications.ts';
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
  pharmacies: Array<{ id: string; name: string; address: string; addressNote: string | null; phones: string[]; lat: number | null; lng: number | null; active: boolean; sourceManaged: boolean }>;
  services: Array<{
    id: string;
    unitId: string;
    name: string;
    requiredDocuments: string[];
    active: boolean;
    requiresAppointment: boolean;
    description?: string | null;
    durationMinutes?: number;
    bookingRules?: Record<string, number>;
    templates?: Array<Record<string, unknown>>;
  }>;
  /** Complaints (StaffComplaintView-shaped) + their timeline; `[ÖRNEK]` data only. */
  complaints: Array<Record<string, any> & { id: string; trackingNo: string; unitId: string | null; status: string; moderationStatus: string; timeline: Array<Record<string, unknown>> }>;
  categories: Array<{ id: string; name: string }>;
  neighborhoods: Array<{ id: string; name: string }>;
  replyTemplates: Array<{ id: string; title: string; body: string; unitId: string | null; categoryId: string | null; active: boolean }>;
  library: {
    reservations: Array<{ id: string; unitId: string; status: string; code: string; startsAt: string; endsAt: string; resource: { name: string; zone: string | null }; citizen: { fullName: string | null }; checkedInAt: string | null }>;
    resources: Array<Record<string, any> & { id: string; unitId: string; name: string; active: boolean }>;
    rules: Record<string, unknown> | null;
    /** Library events (K-037) and their registrations. */
    events: Array<Record<string, any> & { id: string; unitId: string }>;
    registrations: Array<Record<string, any> & { id: string; eventId: string; status: string; seats: number; code: string }>;
  };
  /** Closures from POST /admin/slot-exceptions. */
  exceptions: Array<{ id: string; unitId: string; serviceId: string | null; startsAt: string; endsAt: string; reason: string }>;
  slots: Array<{ id: string; serviceId: string; startsAt: string; endsAt: string; capacity: number; booked: number }>;
  appointments: Array<{ id: string; unitId: string; slotId: string; serviceId: string; status: string; code: string; channel: string; citizen: { fullName: string | null; phone: string }; note: string | null; completedAt: string | null; idemKey?: string }>;
  shifts: Array<{ id: string; pharmacyId: string; startsAt: string; endsAt: string; source: 'SCRAPER' | 'MANUAL'; updatedAt: string }>;
  calls: Record<string, number>;
  /** Satisfaction trend (K-115): answer 500 / answer with no ratings at all. */
  failTrend?: boolean;
  satisfactionEmpty?: boolean;
  /** GET /admin/library/events/{id} answers 500 (K-117). */
  failEventDetail?: boolean;
  /** Content endpoints (markets, announcements, contacts, muhtars, gallery; K-080). */
  content: ContentState;
  /** Faz 4 content endpoints (events, POI, waste days, outages, surveys). */
  faz4: Faz4State;
  /** "Uygulama içeriği" (K-276). */
  appContent: AppContentState;
  lostFound: LostFoundState;
  notifications: NotificationState;
  /** Make `GET /admin/dashboard/summary` answer 500 (error-state test). */
  failDashboard: boolean;
  /**
   * Fault injection for the state sweep (states.e2e.ts): every authenticated GET whose path matches answers
   * 500 `INTERNAL_ERROR` (`mode: 'error'`) or has its connection dropped (`mode: 'drop'`, the panel sees
   * API_UNREACHABLE). Session endpoints (`admin/auth/*`) are never affected.
   */
  failGets: { match: RegExp; mode: 'error' | 'drop' } | null;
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

  const api: FakeApi = { url: '', staff, others: [], audit: [], pharmacies: [], shifts: [], services: [], exceptions: [], complaints: [], categories: [], neighborhoods: [], replyTemplates: [], library: { reservations: [], resources: [], rules: null, events: [], registrations: [] }, slots: [], appointments: [], calls, content: newContentState(), faz4: newFaz4State(), appContent: newAppContentState(), lostFound: newLostFoundState(), notifications: newNotificationState(), failDashboard: false, failGets: null, accessTokenExpiresIn: 600, close: async () => {} };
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
    const raw = Buffer.concat(chunks);
    const isJson = !String(req.headers['content-type'] ?? '').startsWith('multipart/');
    const body = chunks.length && isJson ? JSON.parse(raw.toString('utf8')) : {};
    const multipartFiles = isJson ? 0 : (raw.toString('latin1').match(/name="photos"/g) ?? []).length;
    const path = (req.url ?? '').replace(/\?.*$/, '').replace(/^\/api\/v1\//, '');
    calls[path] = (calls[path] ?? 0) + 1;
    const send = (status: number, data?: unknown) => {
      res.writeHead(status, data === undefined ? {} : { 'content-type': 'application/json' });
      res.end(data === undefined ? undefined : JSON.stringify(data));
    };
    const fail = (status: number, code: string, details?: unknown) => send(status, { code, message: code, requestId: 'req-test', details });
    if (api.failGets && req.method === 'GET' && !path.startsWith('admin/auth/') && api.failGets.match.test(path)) {
      if (api.failGets.mode === 'drop') return void req.socket.destroy();
      return send(500, { code: 'INTERNAL_ERROR', message: '', requestId: 'req-test' });
    }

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

    if (path.startsWith('admin/notifications')) {
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      if (!['UNIT_MANAGER', 'CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'].includes(staff.role)) return fail(403, 'FORBIDDEN');
      const audit = (action: string, entity: string, entityId: string, diff: unknown = {}) =>
        api.audit.unshift({ id: String(auditSeq++).padStart(8, '0'), actorId: staff.id, action, entity, entityId, diff, ip: '127.0.0.1', createdAt: new Date().toISOString() });
      const q = new URL(req.url ?? '', 'http://x').searchParams;
      const ctx = { method: req.method ?? 'GET', path, query: q, body, raw, contentType: String(req.headers['content-type'] ?? ''), send, fail, audit };
      if (handleNotifications(api.notifications, ctx, staff)) return;
    }
    const contentRole = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'].includes(staff.role);
    if (/^admin\/(app-content|markets|market-|announcements|emergency-contacts|neighborhoods|gallery|events|poi|waste-|outages|surveys|lost-found)/.test(path)) {
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      if (!contentRole) return fail(403, 'FORBIDDEN');
      const audit = (action: string, entity: string, entityId: string, diff: unknown = {}) =>
        api.audit.unshift({ id: String(auditSeq++).padStart(8, '0'), actorId: staff.id, action, entity, entityId, diff, ip: '127.0.0.1', createdAt: new Date().toISOString() });
      const q = new URL(req.url ?? '', 'http://x').searchParams;
      const ctx = { method: req.method ?? 'GET', path, query: q, body, raw, contentType: String(req.headers['content-type'] ?? ''), send, fail, audit };
      if (handleContent(api.content, ctx)) return;
      if (handleFaz4(api.faz4, api.content.neighborhoods, ctx)) return;
      if (handleAppContent(api.appContent, ctx)) return;
      if (handleLostFound(api.lostFound, ctx)) return;
    }
    const istDate = (iso: string) => new Date(Date.parse(iso) + 3 * 3600 * 1000).toISOString().slice(0, 10);
    const shiftView = (x: FakeApi['shifts'][number]) => {
      const ph = api.pharmacies.find((p) => p.id === x.pharmacyId)!;
      return { id: x.id, pharmacy: { id: ph.id, name: ph.name }, date: istDate(x.startsAt), startsAt: new Date(x.startsAt).toISOString(), endsAt: new Date(x.endsAt).toISOString(), source: x.source, updatedAt: x.updatedAt };
    };
    const pm = /^admin\/(pharmacies|pharmacy-shifts)(?:\/([^/]+))?$/.exec(path);
    if (pm) {
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      if (!contentRole) return fail(403, 'FORBIDDEN');
      const q = new URL(req.url ?? '', 'http://x').searchParams;
      if (pm[1] === 'pharmacies') {
        if (req.method === 'GET' && !pm[2]) {
          const term = (q.get('q') ?? '').toLocaleLowerCase('tr');
          return send(200, api.pharmacies.filter((p) => !term || `${p.name} ${p.address}`.toLocaleLowerCase('tr').includes(term)));
        }
        if (req.method === 'POST' && !pm[2]) {
          const row = { id: `ph-${api.pharmacies.length + 1}`, active: true, sourceManaged: false, addressNote: null, lat: null, lng: null, ...body };
          api.pharmacies.push(row);
          return send(201, row);
        }
        const row = api.pharmacies.find((p) => p.id === pm[2]);
        if (!row) return fail(404, 'NOT_FOUND');
        if (row.sourceManaged && Object.keys(body).some((k) => k !== 'active')) return fail(409, 'PHARMACY_SOURCE_MANAGED');
        Object.assign(row, body);
        return send(200, row);
      }
      if (req.method === 'GET' && !pm[2]) return send(200, api.shifts.filter((x) => istDate(x.startsAt) === q.get('date')).map(shiftView));
      const tooLong = (a: string, b: string) => Date.parse(b) <= Date.parse(a) || Date.parse(b) - Date.parse(a) > 48 * 3600 * 1000;
      if (req.method === 'POST' && !pm[2]) {
        if (tooLong(body.startsAt, body.endsAt)) return fail(400, 'SHIFT_INVALID');
        const same = api.shifts.find((x) => x.pharmacyId === body.pharmacyId && Date.parse(x.startsAt) === Date.parse(body.startsAt));
        if (same?.source === 'MANUAL') return fail(409, 'SHIFT_CONFLICT');
        if (same) Object.assign(same, { source: 'MANUAL', endsAt: body.endsAt, updatedAt: new Date().toISOString() });
        const row = same ?? { id: `sh-${api.shifts.length + 1}`, pharmacyId: body.pharmacyId, startsAt: body.startsAt, endsAt: body.endsAt, source: 'MANUAL' as const, updatedAt: new Date().toISOString() };
        if (!same) api.shifts.push(row);
        return send(201, shiftView(row));
      }
      const row = api.shifts.find((x) => x.id === pm[2]);
      if (!row) return fail(404, 'NOT_FOUND');
      if (row.source !== 'MANUAL') return fail(409, 'SHIFT_NOT_MANUAL');
      if (req.method === 'DELETE') {
        api.shifts.splice(api.shifts.indexOf(row), 1);
        return send(204);
      }
      if (tooLong(body.startsAt, body.endsAt)) return fail(400, 'SHIFT_INVALID');
      Object.assign(row, { startsAt: body.startsAt, endsAt: body.endsAt, updatedAt: new Date().toISOString() });
      return send(200, shiftView(row));
    }

    // Library events (K-037): list/create per unit, edit (capacity never below seats given), cancel, registrations, ticket QR check-in.
    const em = /^admin\/library\/(?:units\/([^/]+)\/events|events\/(check-in)|events\/([^/]+)(?:\/(cancel|registrations))?)$/.exec(path);
    if (em) {
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      if (!['LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'].includes(staff.role)) return fail(403, 'FORBIDDEN');
      const L = api.library;
      const scoped = (u: string | undefined) => !!u && (isAdmin() || staff.unitIds.includes(u));
      const taken = (id: string) => L.registrations.filter((r) => r.eventId === id && (r.status === 'REGISTERED' || r.status === 'ATTENDED')).reduce((n, r) => n + r.seats, 0);
      const view = (e: Record<string, any>) => ({ ...e, seatsLeft: Math.max(0, e.capacity - taken(e.id)), waitlistLength: L.registrations.filter((r) => r.eventId === e.id && r.status === 'WAITLISTED').length, registrationOpen: e.status === 'ACTIVE' && Date.parse(e.startsAt) > Date.now() });
      if (em[1]) {
        if (!scoped(em[1])) return fail(403, 'FORBIDDEN');
        if (req.method === 'POST') {
          const s0 = Date.parse(body.startsAt);
          const e0 = Date.parse(body.endsAt);
          if (!(e0 > s0) || s0 <= Date.now() || e0 - s0 > 12 * 3600e3) return fail(422, 'DATE_RANGE_INVALID');
          const row = { id: `lev-${L.events.length + 1}`, unitId: em[1], description: null, place: null, audienceNote: null, waitlistCapacity: 10, maxSeatsPerRegistration: 1, registrationOpensAt: null, status: 'ACTIVE', cancelReason: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...body };
          L.events.push(row);
          record('LIBRARY_EVENT_CREATED', row.id);
          return send(201, view(row));
        }
        // Like the API: the list stops 30 days back (older events open by id, K-117).
        return send(200, L.events.filter((e) => e.unitId === em[1] && Date.parse(e.startsAt) >= Date.now() - 30 * 86400e3).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)).map(view));
      }
      if (em[2]) {
        const m = /^KESTELIM:LEV:1:([^:]+):([A-Z0-9]{6})$/.exec(String(body.qrPayload ?? ''));
        if (!m) return fail(400, 'VALIDATION_FAILED');
        const r = L.registrations.find((x) => x.id === m[1]);
        const ev = r && L.events.find((e) => e.id === r.eventId);
        if (!r || !ev || !scoped(ev.unitId)) return fail(404, 'NOT_FOUND');
        if (r.code !== m[2]) return fail(400, 'CHECKIN_CODE_MISMATCH');
        if (Date.now() < Date.parse(ev.startsAt) - 30 * 60000 || Date.now() >= Date.parse(ev.endsAt)) return fail(409, 'LIBRARY_EVENT_CHECKIN_WINDOW');
        if (r.status !== 'REGISTERED') return fail(409, 'APPOINTMENT_NOT_ACTIVE');
        r.status = 'ATTENDED';
        r.checkedInAt = new Date().toISOString();
        return send(200, { id: r.id, status: r.status, seats: r.seats, code: r.code, checkedInAt: r.checkedInAt });
      }
      const ev = L.events.find((e) => e.id === em[3]);
      if (!ev || !scoped(ev.unitId)) return fail(404, 'NOT_FOUND');
      // One event for staff (K-117): any age, counts per registration status, no people.
      if (!em[4] && req.method === 'GET') {
        if (api.failEventDetail) return fail(500, 'INTERNAL');
        const byStatus: Record<string, { registrations: number; seats: number }> = {};
        for (const r of L.registrations.filter((x) => x.eventId === ev.id)) {
          byStatus[r.status] ??= { registrations: 0, seats: 0 };
          byStatus[r.status].registrations += 1;
          byStatus[r.status].seats += r.seats;
        }
        const stamp = ev.createdAt ?? '2026-12-01T09:00:00.000Z';
        return send(200, { ...view(ev), status: ev.status, cancelReason: ev.cancelReason ?? null, createdAt: stamp, updatedAt: ev.updatedAt ?? stamp, registrationsByStatus: byStatus });
      }
      if (em[4] === 'registrations') return send(200, L.registrations.filter((r) => r.eventId === ev.id).map(({ eventId: _e, ...r }) => r));
      const closed = ev.status !== 'ACTIVE' || Date.parse(ev.endsAt) <= Date.now();
      if (em[4] === 'cancel' && req.method === 'POST') {
        if (closed) return fail(409, 'LIBRARY_EVENT_CLOSED');
        const affected = L.registrations.filter((r) => r.eventId === ev.id && (r.status === 'REGISTERED' || r.status === 'WAITLISTED'));
        for (const r of affected) r.status = 'EVENT_CANCELLED';
        Object.assign(ev, { status: 'CANCELLED', cancelReason: body.reason });
        record('LIBRARY_EVENT_CANCELLED', ev.id);
        return send(200, { ...view(ev), notified: affected.length });
      }
      if (!em[4] && req.method === 'PATCH') {
        if (closed) return fail(409, 'LIBRARY_EVENT_CLOSED');
        if (body.capacity !== undefined && body.capacity < taken(ev.id)) return fail(409, 'LIBRARY_EVENT_CAPACITY_TOO_LOW');
        Object.assign(ev, body, { updatedAt: new Date().toISOString() });
        record('LIBRARY_EVENT_UPDATED', ev.id);
        return send(200, view(ev));
      }
    }
    // Library (K-033): day list, QR check-in (−5/+15 min), resources, rules.
    const lm = /^(?:admin\/library\/(?:units\/([^/]+)\/(reservations|rules|resources)|resources\/([^/]+)|(check-in))|library\/units\/([^/]+)\/occupancy)$/.exec(path);
    if (lm) {
      const L = api.library;
      if (lm[5]) {
        const desks = L.resources.filter((r) => r.unitId === lm[5] && r.active && r.type === 'DESK').length;
        return send(200, { totalDesks: desks, occupiedDesks: L.reservations.filter((r) => r.unitId === lm[5] && r.status === 'CHECKED_IN').length, at: new Date().toISOString() });
      }
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      if (!['LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'].includes(staff.role)) return fail(403, 'FORBIDDEN');
      const scoped = (u: string) => isAdmin() || staff.unitIds.includes(u);
      if (lm[4]) {
        const m = /^KESTELIM:LIB:1:([^:]+):([A-Z0-9]{6})$/.exec(String(body.qrPayload ?? ''));
        if (!m) return fail(400, 'VALIDATION_FAILED');
        const r = L.reservations.find((x) => x.id === m[1]);
        if (!r || !scoped(r.unitId)) return fail(404, 'NOT_FOUND');
        if (r.code !== m[2]) return fail(400, 'CHECKIN_CODE_MISMATCH');
        const start = Date.parse(r.startsAt);
        if (Date.now() < start - 5 * 60000 || Date.now() > start + 15 * 60000) return fail(409, 'LIBRARY_CHECKIN_WINDOW');
        if (r.status !== 'BOOKED') return fail(409, 'APPOINTMENT_NOT_ACTIVE');
        r.status = 'CHECKED_IN';
        r.checkedInAt = new Date().toISOString();
        return send(200, { ...r, qrPayload: String(body.qrPayload) });
      }
      if (lm[3]) {
        const r = L.resources.find((x) => x.id === lm[3]);
        if (!r || !scoped(r.unitId)) return fail(404, 'NOT_FOUND');
        Object.assign(r, body);
        return send(200, r);
      }
      if (!scoped(lm[1])) return fail(403, 'FORBIDDEN');
      const q = new URL(req.url ?? '', 'http://x').searchParams;
      if (lm[2] === 'reservations') return send(200, L.reservations.filter((r) => r.unitId === lm[1] && istDate(r.startsAt) === q.get('date')).map(({ unitId: _u, ...r }) => r));
      if (lm[2] === 'rules') {
        if (req.method === 'PUT') {
          if (body.openMinute >= body.closeMinute) return fail(400, 'INVALID_TEMPLATE');
          L.rules = body;
        }
        return send(200, L.rules ?? { openMinute: 540, closeMinute: 1440, slotGranularityMin: 30, maxBlockMinutes: 180, maxMinutesPerDay: 360, bookAheadDays: 1, checkinEarlyMinutes: 5, checkinGraceMinutes: 15, noShowLimit: 3, noShowWindowDays: 30, noShowBlockDays: 7, examPeriods: [] });
      }
      if (req.method === 'POST') {
        const items = body.resources as Array<Record<string, unknown>>;
        if (items.some((x) => L.resources.some((r) => r.unitId === lm[1] && r.name === x.name))) return fail(409, 'UNIT_NAME_TAKEN');
        for (const x of items) L.resources.push({ id: `res-${L.resources.length + 1}`, unitId: lm[1], active: true, zone: null, floor: null, capacity: 1, features: [], ...x } as never);
        return send(201, { created: items.length });
      }
      return send(200, L.resources.filter((r) => r.unitId === lm[1]));
    }

    // Complaints (K-041…K-048): inbox, detail and case actions, scoped like the API.
    if (path === 'complaint-categories') return send(200, { emergencyNotice: '', categories: api.categories });
    if (path === 'neighborhoods') return send(200, api.neighborhoods.map((n) => ({ ...n, muhtar: null })));
    const tm = /^admin\/complaint-reply-templates(?:\/([^/]+))?$/.exec(path);
    if (tm) {
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      const canManage = (unitId: string | null) => isAdmin() || (staff.role === 'UNIT_MANAGER' && unitId !== null && staff.unitIds.includes(unitId));
      if (req.method === 'GET') return send(200, api.replyTemplates.filter((t) => t.active && (t.unitId === null || isAdmin() || staff.unitIds.includes(t.unitId))));
      if (req.method === 'POST') {
        if (!canManage(body.unitId ?? null)) return fail(403, 'FORBIDDEN');
        const row = { id: `tpl-${api.replyTemplates.length + 1}`, title: body.title, body: body.body, unitId: body.unitId ?? null, categoryId: body.categoryId ?? null, active: true };
        api.replyTemplates.push(row);
        return send(201, row);
      }
      const row = api.replyTemplates.find((t) => t.id === tm[1]);
      if (!row) return fail(404, 'NOT_FOUND');
      if (!canManage(row.unitId)) return fail(403, 'FORBIDDEN');
      Object.assign(row, body);
      return send(200, row);
    }
    // Appointment & library usage report (K-038): aggregates only; range rules like AppointmentReportService.range.
    if (path.startsWith('admin/appointment-reports/')) {
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      if (!['UNIT_MANAGER', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'].includes(staff.role)) return fail(403, 'FORBIDDEN');
      const q = new URL(req.url ?? '', 'http://x').searchParams;
      const add = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);
      let from: string;
      let to: string;
      let period = 'custom';
      if (q.get('from') || q.get('to')) {
        from = q.get('from') ?? '';
        to = q.get('to') ?? '';
        if (!from || !to || from > to || (Date.parse(to) - Date.parse(from)) / 86400e3 >= 366) return fail(400, 'DATE_RANGE_INVALID');
      } else {
        const anchorDay = q.get('date') ?? new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
        period = q.get('period') ?? 'week';
        if (period === 'week') {
          from = add(anchorDay, -((new Date(`${anchorDay}T00:00:00Z`).getUTCDay() + 6) % 7));
          to = add(from, 6);
        } else {
          from = `${anchorDay.slice(0, 7)}-01`;
          to = add(new Date(Date.UTC(Number(anchorDay.slice(0, 4)), Number(anchorDay.slice(5, 7)), 1)).toISOString().slice(0, 10), -1);
        }
      }
      const unitId = q.get('unitId');
      if (unitId && !isAdmin() && !staff.unitIds.includes(unitId)) return fail(404, 'NOT_FOUND');
      api.calls[`appointment-report ${from} ${to} ${unitId ?? ''}`] = 1;
      if (path.endsWith('export.csv') || path.endsWith('export.xlsx')) {
        res.writeHead(200, { 'content-type': path.endsWith('csv') ? 'text/csv; charset=utf-8' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'content-disposition': `attachment; filename="randevu-raporu-${from}.${path.endsWith('csv') ? 'csv' : 'xlsx'}"` });
        return res.end(path.endsWith('csv') ? '\uFEFFBirim;Hizmet;Toplam\r\n[ÖRNEK] Zabıta;[ÖRNEK] Ruhsat;12\r\n' : 'PK');
      }
      const counts = { total: 12, booked: 2, completed: 7, noShow: 1, cancelledByUser: 1, cancelledByUnit: 1, offeredCapacity: 20, utilizationPct: 50, noShowRatePct: 12.5 };
      const days: Array<Record<string, unknown>> = [];
      for (let d = from; d <= to; d = add(d, 1)) days.push({ date: d, total: d === from ? 12 : 0, completed: d === from ? 7 : 0, noShow: d === from ? 1 : 0, cancelled: d === from ? 2 : 0 });
      const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, appointments: hour === 10 ? 8 : hour === 14 ? 4 : 0, libraryReservations: hour === 9 ? 9 : 0 }));
      return send(200, {
        period, from, to, generatedAt: new Date().toISOString(),
        totals: { ...counts, byChannel: { APP: 9, PHONE: 2, WALK_IN: 1 } },
        units: [{ unitId: 'u-1', name: '[ÖRNEK] Zabıta', ...counts }],
        services: [{ serviceId: 's-1', unitId: 'u-1', unitName: '[ÖRNEK] Zabıta', name: '[ÖRNEK] İşyeri ruhsatı', ...counts }],
        days, hours,
        library: [{ unitId: 'u-lib', name: '[ÖRNEK] Kent Kütüphanesi', total: 30, checkedIn: 24, noShow: 3, cancelled: 2, booked: 1, usedMinutes: 2970, usedHours: 49.5, noShowRatePct: 11.1 }],
      });
    }
    // Satisfaction trend (K-115): last N weeks/months, Istanbul calendar; aggregates only, unit-scoped like the API.
    if (path === 'admin/satisfaction/trend') {
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      if (!['UNIT_MANAGER', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'].includes(staff.role)) return fail(403, 'FORBIDDEN');
      if (api.failTrend) return fail(500, 'INTERNAL');
      const q = new URL(req.url ?? '', 'http://x').searchParams;
      const period = q.get('period') ?? 'month';
      const count = Number(q.get('count') ?? 6);
      if (!['week', 'month'].includes(period) || !Number.isInteger(count) || count < 1 || count > 24) return fail(400, 'VALIDATION_FAILED');
      const unitId = q.get('unitId');
      if (unitId && !isAdmin() && !staff.unitIds.includes(unitId)) return fail(404, 'NOT_FOUND');
      api.calls[`satisfaction-trend ${period} ${count} ${unitId ?? ''}`] = 1;
      const add = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);
      const today = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
      const periods: Array<Record<string, unknown>> = [];
      for (let i = count - 1; i >= 0; i--) {
        let from: string;
        let to: string;
        if (period === 'week') {
          const monday = add(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
          from = add(monday, -7 * i);
          to = add(from, 6);
        } else {
          const d = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 - i, 1));
          from = d.toISOString().slice(0, 10);
          to = add(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString().slice(0, 10), -1);
        }
        const k = count - 1 - i; // 0 = oldest
        const empty = api.satisfactionEmpty;
        periods.push({
          from, to,
          complaints: empty ? { count: 0, avg: null } : { count: 8 + k, avg: Math.round((3.2 + 0.2 * (k % 4)) * 100) / 100 },
          appointments: empty || k === 1 ? { count: 0, avg: null } : { count: k === 0 ? 3 : 12, avg: k === 0 ? 4 : 4.4 },
          library: empty ? { count: 0, avg: null } : { count: 20, avg: 4.6 },
        });
      }
      const units = [{ id: 'u-1', name: '[ÖRNEK] Zabıta' }, { id: 'u-2', name: '[ÖRNEK] İmar' }, { id: 'u-lib', name: '[ÖRNEK] Kent Kütüphanesi' }].filter((u) => (unitId ? u.id === unitId : isAdmin() || staff.unitIds.includes(u.id)));
      const byUnit = api.satisfactionEmpty ? [] : units.map((u) => ({
        unitId: u.id, unitName: u.name,
        complaints: u.id === 'u-lib' ? { count: 0, avg: null } : { count: u.id === 'u-2' ? 2 : 30, avg: u.id === 'u-2' ? 2.5 : 3.6 },
        appointments: u.id === 'u-lib' ? { count: 0, avg: null } : { count: 40, avg: 4.3 },
        library: u.id === 'u-lib' ? { count: 60, avg: 4.6 } : { count: 0, avg: null },
      }));
      const byCategory = api.satisfactionEmpty || units.every((u) => u.id === 'u-lib') ? [] : [{ categoryId: 'cat-1', categoryName: '[ÖRNEK] Yol ve kaldırım', count: 25, avg: 3.4 }, { categoryId: 'cat-2', categoryName: '[ÖRNEK] Aydınlatma', count: 3, avg: 4.67 }];
      return send(200, { period, unitId: unitId ?? null, periods, byUnit, byCategory });
    }
    if (path === 'admin/complaint-reports/summary') {
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      const q = new URL(req.url ?? '', 'http://x').searchParams;
      const rows = api.complaints.filter((c) => isAdmin() || (c.unitId !== null && staff.unitIds.includes(c.unitId)));
      const byStatus: Record<string, number> = {};
      for (const c of rows) byStatus[c.status] = (byStatus[c.status] ?? 0) + 1;
      api.calls[`summary ${q.get('from')} ${q.get('to')}`] = 1;
      return send(200, {
        from: q.get('from'), to: q.get('to'), total: rows.length, byStatus,
        byCategory: [{ id: 'x', name: '[ÖRNEK] Yol ve kaldırım', count: rows.length }], byUnit: [], byNeighborhood: [{ id: null, name: null, count: rows.length }],
        resolved: 1, resolutionHours: { average: 53.4, median: 30 }, slaMetRate: 0.5, openOverdue: 1,
        satisfaction: { count: 2, average: 4.5, distribution: { '1': 0, '2': 0, '3': 0, '4': 1, '5': 1 } },
      });
    }
    if (path === 'admin/complaint-reports/map') {
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      const q = new URL(req.url ?? '', 'http://x').searchParams;
      const open = ['RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'];
      const items = api.complaints
        .filter((c) => (isAdmin() || (c.unitId !== null && staff.unitIds.includes(c.unitId))) && c.duplicateOfId === null && ['CLEAN', 'APPROVED'].includes(c.moderationStatus))
        .map((c) => ({
          id: c.id, trackingNo: c.trackingNo, title: c.title, status: c.status, priority: c.priority, categoryId: c.categoryId, categoryName: c.categoryName, unitId: c.unitId, unitName: c.unitName,
          neighborhoodId: c.neighborhoodId, neighborhoodName: api.neighborhoods.find((n) => n.id === c.neighborhoodId)?.name ?? null, lat: c.lat, lng: c.lng, supportCount: c.supportCount,
          slaDueAt: c.slaDueAt, overdue: open.includes(c.status) && Date.parse(c.slaDueAt) < Date.now(), createdAt: c.createdAt,
        }));
      return send(200, { from: q.get('from'), to: q.get('to'), truncated: false, items });
    }
    if (path === 'admin/complaint-reports/export.csv') {
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      res.writeHead(200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="sikayetler.csv"' });
      return res.end('\uFEFFTakip no;Durum\r\nKST-2026-000001;Alındı\r\n');
    }
    const km = /^admin\/complaints(?:\/([^/]+)(?:\/(status|replies|notes|assign|priority|moderation|merge|photos))?)?$/.exec(path);
    if (km) {
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      if (!['STAFF', 'UNIT_MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(staff.role)) return fail(403, 'FORBIDDEN');
      const mgr = staff.role !== 'STAFF';
      const visible = (c: FakeApi['complaints'][number]) =>
        (isAdmin() || (c.unitId !== null && staff.unitIds.includes(c.unitId))) && (mgr || (c.moderationStatus !== 'FLAGGED' && c.moderationStatus !== 'HIDDEN'));
      const view = ({ timeline: _t, photos: _p, guest: _g, ...c }: FakeApi['complaints'][number]) => ({ ...c, slaBreached: ['RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'].includes(c.status) && Date.parse(c.slaDueAt) < Date.now() });
      const detail = (c: FakeApi['complaints'][number]) => ({ complaint: view(c), timeline: c.timeline, photos: c.photos ?? [], citizen: c.guest ? null : { fullName: '[ÖRNEK] Vatandaş', phoneE164: '+905550000000' } });
      const event = (c: FakeApi['complaints'][number], type: string, visibleToCitizen: boolean, payload: Record<string, unknown>) =>
        c.timeline.push({ id: `ev-${c.timeline.length + 1}-${c.id}`, type, actorId: staff.id, visibleToCitizen, payload, createdAt: new Date().toISOString() });
      if (!km[1] && req.method === 'POST') {
        const key = String(req.headers['idempotency-key'] ?? '');
        if (!key) return fail(400, 'IDEMPOTENCY_KEY_REQUIRED');
        const replay = api.complaints.find((x) => x.idemKey === key);
        if (replay) return send(200, { id: replay.id, ...detail(replay) });
        const cat = api.categories.find((x) => x.id === body.categoryId);
        if (!cat) return fail(400, 'COMPLAINT_CATEGORY_INVALID');
        const n = api.complaints.length + 1;
        const c = {
          id: `c-${n}`, trackingNo: `KST-2026-${String(n).padStart(6, '0')}`, kind: body.kind, channel: body.channel, contactName: body.contactName ?? null, contactPhone: body.contactPhone ?? null,
          categoryId: cat.id, categoryName: cat.name, title: body.title, description: body.description, status: 'RECEIVED', priority: 'NORMAL', unitId: staff.unitIds[0] ?? null, unitName: null,
          assigneeId: null, neighborhoodId: body.neighborhoodId ?? null, lat: null, lng: null, addressText: body.addressText ?? null, moderationStatus: 'CLEAN', moderationReasons: [],
          slaDueAt: new Date(Date.now() + 48 * 3600 * 1000).toISOString(), escalationLevel: 0, reopenCount: 0, supportCount: 0, resolvedAt: null, closedAt: null,
          satisfactionScore: null, satisfactionNote: null, duplicateOfId: null, createdAt: new Date().toISOString(), idemKey: key, timeline: [],
        };
        api.complaints.push(c);
        return send(201, { id: c.id, ...detail(c) });
      }
      if (!km[1]) {
        const q = new URL(req.url ?? '', 'http://x').searchParams;
        const mod = q.get('moderation') ?? 'VISIBLE';
        if (mod !== 'VISIBLE' && !mgr) return fail(403, 'FORBIDDEN');
        const term = (q.get('q') ?? '').toLocaleLowerCase('tr');
        const rows = api.complaints.filter(
          (c) =>
            visible(c) &&
            (mod === 'FLAGGED' ? c.moderationStatus === 'FLAGGED' : mod === 'HIDDEN' ? c.moderationStatus === 'HIDDEN' : c.moderationStatus === 'CLEAN' || c.moderationStatus === 'APPROVED') &&
            (!q.get('status') || c.status === q.get('status')) &&
            (!q.get('priority') || c.priority === q.get('priority')) &&
            (!q.get('categoryId') || c.categoryId === q.get('categoryId')) &&
            (!term || `${c.trackingNo} ${c.title}`.toLocaleLowerCase('tr').includes(term)),
        );
        const page = Number(q.get('page') ?? 1);
        const pageSize = Number(q.get('pageSize') ?? 25);
        const isOpen = (c: { status: string }) => ['RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'].includes(c.status);
        rows.sort((a, b) => (isOpen(a) !== isOpen(b) ? (isOpen(a) ? -1 : 1) : isOpen(a) ? Date.parse(a.slaDueAt) - Date.parse(b.slaDueAt) || 0 : Date.parse(b.createdAt) - Date.parse(a.createdAt) || 0));
        return send(200, { items: rows.slice((page - 1) * pageSize, page * pageSize).map(view), total: rows.length, page, pageSize });
      }
      const c = api.complaints.find((x) => x.id === km[1]);
      if (!c || !visible(c)) return fail(404, 'NOT_FOUND');
      if (!km[2]) return send(200, detail(c));
      const open = ['RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'];
      switch (km[2]) {
        case 'status': {
          const allowed: Record<string, string[]> = { RECEIVED: ['TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REJECTED'], IN_PROGRESS: ['RESOLVED', 'REJECTED'], TRIAGED: ['ASSIGNED', 'IN_PROGRESS', 'REJECTED'], ASSIGNED: ['IN_PROGRESS', 'RESOLVED', 'REJECTED'], RESOLVED: ['CLOSED', 'IN_PROGRESS'] };
          if (!(allowed[c.status] ?? []).includes(body.to)) return fail(409, 'COMPLAINT_STATE_INVALID');
          if ((body.to === 'RESOLVED' || body.to === 'REJECTED') && !body.message) return fail(400, 'COMPLAINT_MESSAGE_REQUIRED');
          event(c, 'STATUS_CHANGED', true, { author: 'MUNICIPALITY', from: c.status, to: body.to, text: body.message });
          c.status = body.to;
          break;
        }
        case 'replies':
          event(c, 'COMMENT', true, { author: 'MUNICIPALITY', text: body.text });
          break;
        case 'notes':
          event(c, 'COMMENT', false, { text: body.text });
          break;
        case 'assign':
          if (body.unitId && body.unitId !== c.unitId) {
            if (!mgr) return fail(403, 'FORBIDDEN');
            c.unitId = body.unitId;
            c.unitName = staff.units.find((u) => u.id === body.unitId)?.name ?? null;
          }
          if ('assigneeId' in body) c.assigneeId = body.assigneeId;
          event(c, 'ASSIGNED', false, {});
          break;
        case 'priority':
          if (!mgr) return fail(403, 'FORBIDDEN');
          c.priority = body.priority;
          event(c, 'PRIORITY_CHANGED', false, { priority: body.priority });
          break;
        case 'moderation':
          if (!mgr) return fail(403, 'FORBIDDEN');
          if (c.moderationStatus !== 'FLAGGED') return fail(409, 'COMPLAINT_STATE_INVALID');
          c.moderationStatus = body.decision === 'APPROVE' ? 'APPROVED' : 'HIDDEN';
          event(c, 'MODERATED', body.decision === 'HIDE', { text: body.message });
          break;
        case 'photos': {
          const kind = new URL(req.url ?? '', 'http://x').searchParams.get('kind');
          if (!multipartFiles) return fail(400, 'VALIDATION_FAILED');
          c.photoCount = (c.photoCount ?? 0) + multipartFiles;
          event(c, 'MEDIA_ADDED', true, { author: 'MUNICIPALITY', kind, count: multipartFiles });
          break;
        }
        case 'merge': {
          if (!mgr) return fail(403, 'FORBIDDEN');
          const target = api.complaints.find((x) => x.id === body.intoId);
          if (!target || !visible(target)) return fail(404, 'NOT_FOUND');
          if (!open.includes(c.status) || !open.includes(target.status)) return fail(409, 'COMPLAINT_STATE_INVALID');
          event(c, 'MERGED', true, { author: 'MUNICIPALITY', from: c.status, to: 'CLOSED', text: `${target.trackingNo} ile birleştirildi` });
          c.status = 'CLOSED';
          c.duplicateOfId = target.id;
          break;
        }
      }
      return send(200, detail(c));
    }

    // Panel home snapshot (K-079): derived from the fake appointments / complaints, scoped like the API (units of the caller).
    if (path === 'admin/dashboard/summary' && req.method === 'GET') {
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      if (!['STAFF', 'UNIT_MANAGER', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'].includes(staff.role)) return fail(403, 'FORBIDDEN');
      if (api.failDashboard) return fail(500, 'INTERNAL_ERROR');
      const dq = new URL(req.url ?? '', 'http://x').searchParams;
      const date = dq.get('date') ?? new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
      const all = isAdmin();
      const mine = (unitId: string | null) => all || (!!unitId && staff.unitIds.includes(unitId));
      const dayOf = (iso: string) => new Date(Date.parse(iso) + 3 * 3600 * 1000).toISOString().slice(0, 10);
      const todays = api.appointments.filter((a) => mine(a.unitId) && dayOf(api.slots.find((x) => x.id === a.slotId)?.startsAt ?? '1970-01-01T00:00:00Z') === date);
      const n = (st: string[]) => todays.filter((a) => st.includes(a.status)).length;
      const open = ['RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'];
      const cs = api.complaints.filter((c) => mine(c.unitId));
      const rated = cs.filter((c) => typeof c.satisfactionScore === 'number');
      return send(200, {
        date,
        generatedAt: new Date().toISOString(),
        scope: all ? 'ALL_UNITS' : 'OWN_UNITS',
        appointments: { total: todays.length, booked: n(['BOOKED']), completed: n(['COMPLETED']), noShow: n(['NO_SHOW']), cancelled: n(['CANCELLED_BY_USER', 'CANCELLED_BY_UNIT']) },
        complaints: {
          receivedToday: cs.filter((c) => typeof c.createdAt === 'string' && dayOf(c.createdAt) === date).length,
          open: cs.filter((c) => open.includes(c.status)).length,
          slaOverdue: cs.filter((c) => open.includes(c.status) && c.slaBreached).length,
          awaitingModeration: cs.filter((c) => c.moderationStatus === 'FLAGGED').length,
        },
        satisfaction: { last30DaysAverage: rated.length ? Math.round((rated.reduce((t, c) => t + c.satisfactionScore, 0) / rated.length) * 10) / 10 : null, ratings: rated.length },
      });
    }

    // K-109: one service, closures of a unit, lifting a closure.
    {
      const k = /^admin\/(?:services\/([^/]+)|units\/([^/]+)\/slot-exceptions|slot-exceptions\/([^/]+))$/.exec(path);
      if (k && ((k[1] || k[2]) && req.method === 'GET' || (k[3] && req.method === 'DELETE'))) {
        if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
        const desk = ['STAFF', 'UNIT_MANAGER', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'].includes(staff.role);
        const scoped = (unitId: string) => isAdmin() || staff.unitIds.includes(unitId);
        if (k[1]) {
          if (!desk) return fail(403, 'FORBIDDEN');
          const svc = api.services.find((x) => x.id === k[1]);
          if (!svc || !scoped(svc.unitId)) return fail(404, 'NOT_FOUND');
          return send(200, { description: null, durationMinutes: 10, bookingRules: {}, templates: [], ...svc });
        }
        if (k[2]) {
          if (!desk) return fail(403, 'FORBIDDEN');
          if (!scoped(k[2])) return fail(403, 'FORBIDDEN');
          return send(200, api.exceptions.filter((x) => x.unitId === k[2] && Date.parse(x.endsAt) > Date.now()).map((x) => ({ createdById: staff.id, createdAt: new Date().toISOString(), ...x })));
        }
        if (!['UNIT_MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(staff.role)) return fail(403, 'FORBIDDEN');
        const ex = api.exceptions.find((x) => x.id === k[3]);
        if (!ex) return fail(404, 'NOT_FOUND');
        if (!scoped(ex.unitId)) return fail(403, 'FORBIDDEN');
        api.exceptions.splice(api.exceptions.indexOf(ex), 1);
        const reopened = api.slots.filter((x) => api.services.find((v) => v.id === x.serviceId)?.unitId === ex.unitId && Date.parse(x.startsAt) < Date.parse(ex.endsAt) && Date.parse(x.endsAt) > Date.parse(ex.startsAt) && Date.parse(x.startsAt) > Date.now()).length;
        api.audit.unshift({ id: String(auditSeq++).padStart(8, '0'), actorId: staff.id, action: 'SLOT_EXCEPTION_DELETED', entity: 'slot_exception', entityId: ex.id, diff: {}, ip: '127.0.0.1', createdAt: new Date().toISOString() });
        return send(200, { id: ex.id, reopenedSlots: reopened });
      }
    }

    // Appointment set-up (K-031 admin catalog, K-032 closures): POST/PATCH units, services, templates, generate, slot-exceptions.
    const managerRole = ['UNIT_MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(staff.role);
    const cm = /^admin\/(?:units(?:\/([^/]+))?(\/services)?|services\/([^/]+)(\/templates|\/slots\/generate)?|slot-exceptions)$/.exec(path);
    if (cm && !(req.method === 'GET')) {
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      const scoped = (unitId: string | undefined) => !!unitId && (isAdmin() || staff.unitIds.includes(unitId));
      if (path === 'admin/units' && req.method === 'POST') {
        if (!isAdmin()) return fail(403, 'FORBIDDEN');
        if (staff.units.some((u) => u.name === body.name)) return fail(409, 'UNIT_NAME_TAKEN');
        const unit = { id: `u-${staff.units.length + 1}`, ...body, active: true };
        staff.units.push(unit);
        return send(201, unit);
      }
      if (cm[1] && !cm[2] && req.method === 'PATCH') {
        if (!isAdmin()) return fail(403, 'FORBIDDEN');
        const unit = staff.units.find((u) => u.id === cm[1]);
        if (!unit) return fail(404, 'NOT_FOUND');
        Object.assign(unit, body);
        return send(200, unit);
      }
      if (!managerRole) return fail(403, 'FORBIDDEN');
      if (cm[1] && cm[2] && req.method === 'POST') {
        if (!scoped(cm[1])) return fail(403, 'FORBIDDEN');
        if (api.services.some((x) => x.unitId === cm[1] && x.name === body.name)) return fail(409, 'SERVICE_NAME_TAKEN');
        const svc = { id: `s-${api.services.length + 1}`, unitId: cm[1], active: true, requiresAppointment: true, requiredDocuments: [], templates: [], ...body };
        api.services.push(svc);
        return send(201, svc);
      }
      if (path === 'admin/slot-exceptions' && req.method === 'POST') {
        if (!scoped(body.unitId)) return fail(403, 'FORBIDDEN');
        if (!(Date.parse(body.endsAt) > Date.parse(body.startsAt))) return fail(400, 'INVALID_DATE_RANGE');
        const ex = { id: `ex-${api.exceptions.length + 1}`, unitId: body.unitId, serviceId: body.serviceId ?? null, startsAt: body.startsAt, endsAt: body.endsAt, reason: body.reason };
        api.exceptions.push(ex);
        const inRange = api.slots.filter((x) => {
          const sv = api.services.find((v) => v.id === x.serviceId);
          return sv?.unitId === body.unitId && (!body.serviceId || sv.id === body.serviceId) && Date.parse(x.startsAt) < Date.parse(body.endsAt) && Date.parse(x.endsAt) > Date.parse(body.startsAt);
        });
        let cancelled = 0;
        for (const a of api.appointments) {
          if (a.status === 'BOOKED' && inRange.some((x) => x.id === a.slotId)) {
            a.status = 'CANCELLED_BY_UNIT';
            cancelled++;
          }
        }
        return send(201, { id: ex.id, closedSlots: inRange.length, cancelledAppointments: cancelled });
      }
      const svc = api.services.find((x) => x.id === cm[3]);
      if (!svc || !scoped(svc.unitId)) return fail(403, 'FORBIDDEN');
      if (!cm[4] && req.method === 'PATCH') {
        Object.assign(svc, body);
        return send(200, svc);
      }
      if (cm[4] === '/templates' && req.method === 'PUT') {
        const bad = (body.templates as Array<Record<string, number>>).find((t) => !(t.startMinute < t.endMinute) || t.slotMinutes > t.endMinute - t.startMinute);
        if (bad) return fail(400, 'INVALID_TEMPLATE', { template: bad });
        svc.templates = (body.templates as Array<Record<string, unknown>>).map((t, i) => ({ id: `t-${i}`, ...t, activeFrom: `${t.activeFrom}T00:00:00.000Z`, activeTo: t.activeTo ? `${t.activeTo}T00:00:00.000Z` : null }));
        return send(200, svc.templates);
      }
      if (cm[4] === '/slots/generate' && req.method === 'POST') {
        const perDay = (svc.templates ?? []).reduce((n, t) => n + Math.floor(((t.endMinute as number) - (t.startMinute as number)) / (t.slotMinutes as number)), 0);
        return send(200, { created: perDay * Math.ceil((body.days ?? 28) / 7) });
      }
      return fail(404, 'NOT_FOUND');
    }

    const deskRole = ['STAFF', 'UNIT_MANAGER', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'].includes(staff.role);
    const inScope = (unitId: string) => isAdmin() || staff.unitIds.includes(unitId);
    const apptView = (a: FakeApi['appointments'][number]) => {
      const sl = api.slots.find((x) => x.id === a.slotId)!;
      const sv = api.services.find((x) => x.id === a.serviceId)!;
      return { id: a.id, status: a.status, code: a.code, channel: a.channel, startsAt: sl.startsAt, endsAt: sl.endsAt, service: { id: sv.id, name: sv.name }, citizen: a.citizen, note: a.note, completedAt: a.completedAt };
    };
    const am = /^(?:admin\/units\/([^/]+)\/(services|appointments)|admin\/appointments(?:\/([^/]+)\/(no-show|cancel)|\/(check-in))?|services\/([^/]+)\/slots)$/.exec(path);
    if (am) {
      const q = new URL(req.url ?? '', 'http://x').searchParams;
      if (am[6]) {
        const day = q.get('from');
        return send(200, api.slots.filter((x) => x.serviceId === am[6] && istDate(x.startsAt) === day).map((x) => ({
          id: x.id, startsAt: x.startsAt, endsAt: x.endsAt, capacity: x.capacity, available: x.capacity - x.booked,
          state: Date.parse(x.startsAt) < Date.now() ? 'PAST' : x.booked >= x.capacity ? 'FULL' : 'AVAILABLE',
        })));
      }
      if (!authed(req)) return fail(401, 'UNAUTHENTICATED');
      if (!deskRole) return fail(403, 'FORBIDDEN');
      if (am[1]) {
        if (!inScope(am[1])) return fail(404, 'NOT_FOUND');
        if (am[2] === 'services') return send(200, api.services.filter((x) => x.unitId === am[1]).map((x) => ({ description: null, durationMinutes: 15, bookingRules: {}, templates: [], ...x })));
        return send(200, api.appointments.filter((a) => a.unitId === am[1] && istDate(api.slots.find((x) => x.id === a.slotId)!.startsAt) === q.get('date')).map(apptView));
      }
      if (am[5]) {
        let a: FakeApi['appointments'][number] | undefined;
        if (body.qrPayload) {
          const parts = String(body.qrPayload).split(':');
          a = api.appointments.find((x) => x.id === parts[3]);
          if (a && a.code !== parts[4]) return fail(400, 'CHECKIN_CODE_MISMATCH');
        } else {
          a = api.appointments.find((x) => x.id === body.appointmentId);
          if (a && a.code !== body.code) return fail(400, 'CHECKIN_CODE_MISMATCH');
        }
        if (!a || !inScope(a.unitId)) return fail(404, 'NOT_FOUND');
        if (a.status !== 'BOOKED') return fail(409, 'APPOINTMENT_NOT_ACTIVE');
        a.status = 'COMPLETED';
        a.completedAt = new Date().toISOString();
        return send(200, apptView(a));
      }
      if (am[3]) {
        const a = api.appointments.find((x) => x.id === am[3]);
        if (!a || !inScope(a.unitId)) return fail(404, 'NOT_FOUND');
        if (a.status !== 'BOOKED') return fail(409, 'APPOINTMENT_NOT_ACTIVE');
        if (am[4] === 'no-show') {
          if (Date.parse(api.slots.find((x) => x.id === a.slotId)!.startsAt) > Date.now()) return fail(409, 'NO_SHOW_TOO_EARLY');
          a.status = 'NO_SHOW';
        } else {
          if (!body.reason) return fail(400, 'VALIDATION_FAILED');
          a.status = 'CANCELLED_BY_UNIT';
          a.note = body.reason;
        }
        return send(200, apptView(a));
      }
      // Phone booking
      const key = req.headers['idempotency-key'];
      if (!key) return fail(400, 'IDEMPOTENCY_KEY_REQUIRED');
      const replay = api.appointments.find((x) => x.idemKey === key);
      if (replay) return send(200, { ...apptView(replay), qrPayload: `KESTELIM:APPT:1:${replay.id}:${replay.code}` });
      if (!/^(\+90|0)?5\d{9}$/.test(String(body.phone).replace(/\s/g, ''))) return fail(400, 'PHONE_INVALID');
      const sl = api.slots.find((x) => x.id === body.slotId);
      if (!sl) return fail(409, 'SLOT_NOT_AVAILABLE');
      if (sl.booked >= sl.capacity) return fail(409, 'SLOT_FULL');
      sl.booked++;
      const a = { id: `ap-${api.appointments.length + 1}`, unitId: api.services.find((x) => x.id === sl.serviceId)!.unitId, slotId: sl.id, serviceId: sl.serviceId, status: 'BOOKED', code: 'PH' + String(api.appointments.length + 1).padStart(4, 'X'), channel: 'PHONE', citizen: { fullName: body.fullName ?? null, phone: '+90' + String(body.phone).replace(/\D/g, '').slice(-10) }, note: body.note ?? null, completedAt: null, idemKey: String(key) };
      api.appointments.push(a);
      return send(201, { ...apptView(a), qrPayload: `KESTELIM:APPT:1:${a.id}:${a.code}` });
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
        if (staff.role === 'CONTENT_EDITOR') return fail(403, 'FORBIDDEN'); // API DESK list has no CONTENT_EDITOR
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

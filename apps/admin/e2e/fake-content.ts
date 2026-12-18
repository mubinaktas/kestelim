import { randomUUID } from 'node:crypto';

/**
 * Content endpoints of apps/api (`/admin/markets`, `/announcements`, `/emergency-contacts`, `/neighborhoods`,
 * `/gallery`; K-080) for the panel e2e tests. Shapes follow content-admin.service.ts; `[ÖRNEK]` data only.
 * Mirrors the API's checks that the screens depend on (source required, conflicts, photo rights).
 */
type Row = Record<string, any> & { id: string };

export type ContentState = {
  /** GET /admin/neighborhoods answers 500 (supporting-list failure). */
  failNeighborhoods?: boolean;
  markets: Row[];
  announcements: Row[];
  contacts: Row[];
  neighborhoods: Row[];
  gallery: Row[];
  /** Last multipart upload: field names and the file size, for assertions. */
  lastUpload: { fields: Record<string, string>; fileBytes: number } | null;
};

export const newContentState = (): ContentState => ({ markets: [], announcements: [], contacts: [], neighborhoods: [], gallery: [], lastUpload: null });

export type Ctx = {
  method: string;
  path: string;
  query: URLSearchParams;
  body: any;
  raw: Buffer;
  contentType: string;
  send(status: number, data?: unknown): void;
  fail(status: number, code: string, details?: unknown): void;
  audit(action: string, entity: string, entityId: string, diff?: unknown): void;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const today = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
const badSource = (b: any) => typeof b.source !== 'string' || b.source.trim().length < 3 || !DAY.test(b.sourceCheckedOn ?? '') || b.sourceCheckedOn > today();

function parseMultipart(raw: Buffer, contentType: string): { fields: Record<string, string>; fileBytes: number } {
  const boundary = /boundary=(?:"([^"]+)"|([^;]+))/.exec(contentType);
  const fields: Record<string, string> = {};
  let fileBytes = 0;
  if (!boundary) return { fields, fileBytes };
  const sep = `--${boundary[1] ?? boundary[2]}`;
  for (const part of raw.toString('latin1').split(sep)) {
    const m = /name="([^"]+)"(; filename="[^"]*")?\r\n(?:[^\r\n]+\r\n)*\r\n([\s\S]*?)\r\n$/.exec(part);
    if (!m) continue;
    if (m[2]) fileBytes = Buffer.byteLength(m[3], 'latin1');
    else fields[m[1]] = Buffer.from(m[3], 'latin1').toString('utf8');
  }
  return { fields, fileBytes };
}

const view = (m: Row) => ({ ...m, schedule: [...m.schedule].sort((a, b) => a.weekday - b.weekday), exceptions: [...m.exceptions].sort((a, b) => a.date.localeCompare(b.date)) });
const now = () => new Date().toISOString();

export function handleContent(s: ContentState, c: Ctx): boolean {
  const { method, path, body, send, fail } = c;
  let m: RegExpExecArray | null;

  // ── markets ──
  if (path === 'admin/markets') {
    if (method === 'GET') return send(200, s.markets.map(view)), true;
    if (method === 'POST') {
      if (badSource(body) || !body.name || !body.address) return fail(400, 'VALIDATION_FAILED'), true;
      const row = { id: randomUUID(), active: true, schedule: [], exceptions: [], ...body, sourceCheckedAt: `${body.sourceCheckedOn}T00:00:00.000Z` };
      s.markets.push(row);
      c.audit('MARKET_CREATED', 'market', row.id);
      return send(201, view(row)), true;
    }
  }
  if ((m = /^admin\/markets\/([^/]+)(?:\/(schedule|exceptions))?$/.exec(path))) {
    const row = s.markets.find((x) => x.id === m![1]);
    if (!row) return fail(404, 'NOT_FOUND'), true;
    if (!m[2] && method === 'PATCH') {
      if ((body.source !== undefined || body.sourceCheckedOn !== undefined) && badSource(body)) return fail(400, 'VALIDATION_FAILED'), true;
      Object.assign(row, body);
      if (body.sourceCheckedOn) row.sourceCheckedAt = `${body.sourceCheckedOn}T00:00:00.000Z`;
      c.audit('MARKET_UPDATED', 'market', row.id, body);
      return send(200, view(row)), true;
    }
    if (m[2] === 'schedule' && method === 'POST') {
      if (row.schedule.some((r: Row) => r.weekday === body.weekday && r.activeFrom === body.activeFrom)) return fail(409, 'MARKET_RULE_EXISTS'), true;
      row.schedule.push({ id: randomUUID(), ...body });
      c.audit('MARKET_SCHEDULE_ADDED', 'market_schedule', row.id, body);
      return send(201, view(row)), true;
    }
    if (m[2] === 'exceptions' && method === 'POST') {
      if (row.exceptions.some((r: Row) => r.date === body.date)) return fail(409, 'MARKET_EXCEPTION_EXISTS'), true;
      row.exceptions.push({ id: randomUUID(), movedAddress: null, newOpensAt: null, newClosesAt: null, ...body });
      c.audit('MARKET_EXCEPTION_ADDED', 'market_exception', row.id, body);
      return send(201, view(row)), true;
    }
    if (!m[2] && method === 'GET') return send(200, view(row)), true;
  }
  // PATCH (K-147): same conflict rules as create; an exception's fields of other types are cleared like the API's checkException.
  if ((m = /^admin\/market-(schedules|exceptions)\/([^/]+)$/.exec(path)) && method === 'PATCH') {
    const key = m[1] === 'schedules' ? 'schedule' : 'exceptions';
    const owner = s.markets.find((x) => x[key].some((r: Row) => r.id === m![2]));
    if (!owner) return fail(404, 'NOT_FOUND'), true;
    const row = owner[key].find((r: Row) => r.id === m![2]);
    if (key === 'schedule') {
      const next = { ...row, ...body };
      if (owner.schedule.some((r: Row) => r.id !== row.id && r.weekday === next.weekday && r.activeFrom === next.activeFrom)) return fail(409, 'MARKET_RULE_EXISTS'), true;
      Object.assign(row, body);
      c.audit('MARKET_SCHEDULE_UPDATED', 'market_schedule', row.id, body);
    } else {
      const next = { ...row, ...body };
      if (owner.exceptions.some((r: Row) => r.id !== row.id && r.date === next.date)) return fail(409, 'MARKET_EXCEPTION_EXISTS'), true;
      Object.assign(row, body, next.type !== 'MOVED' ? { movedAddress: null } : {}, next.type !== 'TIME_CHANGED' ? { newOpensAt: null, newClosesAt: null } : {});
      c.audit('MARKET_EXCEPTION_UPDATED', 'market_exception', row.id, body);
    }
    return send(200, view(owner)), true;
  }
  if ((m = /^admin\/market-(schedules|exceptions)\/([^/]+)$/.exec(path)) && method === 'DELETE') {
    const key = m[1] === 'schedules' ? 'schedule' : 'exceptions';
    const owner = s.markets.find((x) => x[key].some((r: Row) => r.id === m![2]));
    if (!owner) return fail(404, 'NOT_FOUND'), true;
    owner[key] = owner[key].filter((r: Row) => r.id !== m![2]);
    c.audit(m[1] === 'schedules' ? 'MARKET_SCHEDULE_DELETED' : 'MARKET_EXCEPTION_DELETED', 'market', owner.id);
    return send(204), true;
  }

  // ── announcements ──
  if (path === 'admin/announcements') {
    if (method === 'GET') {
      const type = c.query.get('type');
      const page = Number(c.query.get('page') ?? 1);
      const size = Number(c.query.get('pageSize') ?? 25);
      const rows = s.announcements.filter((a) => !type || a.type === type).sort((a, b) => b.publishStartAt.localeCompare(a.publishStartAt));
      return send(200, { items: rows.slice((page - 1) * size, page * size), page, pageSize: size, total: rows.length }), true;
    }
    if (method === 'POST') {
      if (!body.title || !body.body || !body.publishStartAt) return fail(400, 'VALIDATION_FAILED'), true;
      const t = Date.now();
      const start = Date.parse(body.publishStartAt);
      const end = body.publishEndAt ? Date.parse(body.publishEndAt) : null;
      const row = {
        id: randomUUID(),
        targetNeighborhoodIds: [],
        ...body,
        publishEndAt: body.publishEndAt ?? null,
        state: start > t ? 'SCHEDULED' : end && end < t ? 'ENDED' : 'LIVE',
        pushRequestedAt: body.requestPush ? now() : null,
        pushSentAt: null,
      };
      delete row.requestPush;
      s.announcements.push(row);
      c.audit('ANNOUNCEMENT_CREATED', 'announcement', row.id);
      return send(201, row), true;
    }
  }
  if ((m = /^admin\/announcements\/([^/]+)$/.exec(path))) {
    const row = s.announcements.find((x) => x.id === m![1]);
    if (!row) return fail(404, 'NOT_FOUND'), true;
    if (method === 'PATCH') {
      if (row.pushSentAt && body.requestPush !== undefined) return fail(409, 'ANNOUNCEMENT_PUSH_SENT'), true;
      const { requestPush, ...rest } = body;
      Object.assign(row, rest);
      if (requestPush !== undefined) row.pushRequestedAt = requestPush ? (row.pushRequestedAt ?? now()) : null;
      c.audit('ANNOUNCEMENT_UPDATED', 'announcement', row.id, body);
      return send(200, row), true;
    }
    if (method === 'DELETE') {
      s.announcements = s.announcements.filter((x) => x !== row);
      c.audit('ANNOUNCEMENT_DELETED', 'announcement', row.id);
      return send(204), true;
    }
  }

  // ── emergency contacts ──
  if (path === 'admin/emergency-contacts') {
    if (method === 'GET') return send(200, [...s.contacts].sort((a, b) => a.sortOrder - b.sortOrder)), true;
    if (method === 'POST') {
      if (badSource(body) || !/^[0-9 ()+-]{3,20}$/.test(body.number ?? '')) return fail(400, 'VALIDATION_FAILED'), true;
      const row = { id: randomUUID(), sortOrder: 0, ...body, sourceCheckedAt: `${body.sourceCheckedOn}T00:00:00.000Z` };
      delete row.sourceCheckedOn;
      s.contacts.push(row);
      c.audit('EMERGENCY_CONTACT_CREATED', 'emergency_contact', row.id);
      return send(201, row), true;
    }
  }
  if ((m = /^admin\/emergency-contacts\/([^/]+)$/.exec(path))) {
    const row = s.contacts.find((x) => x.id === m![1]);
    if (!row) return fail(404, 'NOT_FOUND'), true;
    if (method === 'PATCH') {
      if (body.number !== undefined && body.number !== row.number && !body.sourceCheckedOn) return fail(400, 'VALIDATION_FAILED'), true;
      const { sourceCheckedOn, ...rest } = body;
      Object.assign(row, rest);
      if (sourceCheckedOn) row.sourceCheckedAt = `${sourceCheckedOn}T00:00:00.000Z`;
      c.audit('EMERGENCY_CONTACT_UPDATED', 'emergency_contact', row.id, body);
      return send(200, row), true;
    }
    if (method === 'DELETE') {
      s.contacts = s.contacts.filter((x) => x !== row);
      c.audit('EMERGENCY_CONTACT_DELETED', 'emergency_contact', row.id);
      return send(204), true;
    }
  }

  // ── neighborhoods (muhtar directory) ──
  if (path === 'admin/neighborhoods') {
    if (method === 'GET' && s.failNeighborhoods) return fail(500, 'INTERNAL'), true;
    if (method === 'GET') return send(200, [...s.neighborhoods].sort((a, b) => a.name.localeCompare(b.name, 'tr'))), true;
    if (method === 'POST') {
      if (badSource(body) || !body.name) return fail(400, 'VALIDATION_FAILED'), true;
      if (s.neighborhoods.some((n) => n.name === body.name)) return fail(409, 'NEIGHBORHOOD_NAME_TAKEN'), true;
      const { sourceCheckedOn, ...rest } = body;
      const row = { id: randomUUID(), ...rest, sourceCheckedAt: `${sourceCheckedOn}T00:00:00.000Z` };
      s.neighborhoods.push(row);
      c.audit('NEIGHBORHOOD_CREATED', 'neighborhood', row.id);
      return send(201, row), true;
    }
  }
  if ((m = /^admin\/neighborhoods\/([^/]+)$/.exec(path)) && method === 'PATCH') {
    const row = s.neighborhoods.find((x) => x.id === m![1]);
    if (!row) return fail(404, 'NOT_FOUND'), true;
    const changesMuhtar = ['muhtarName', 'muhtarPhone', 'muhtarAddress'].some((k) => body[k] !== undefined && body[k] !== row[k]);
    if (changesMuhtar && !body.sourceCheckedOn) return fail(400, 'VALIDATION_FAILED'), true;
    const { sourceCheckedOn, ...rest } = body;
    Object.assign(row, rest);
    if (sourceCheckedOn) row.sourceCheckedAt = `${sourceCheckedOn}T00:00:00.000Z`;
    c.audit('NEIGHBORHOOD_UPDATED', 'neighborhood', row.id, body);
    return send(200, row), true;
  }

  // ── gallery ──
  if (path === 'admin/gallery') {
    if (method === 'GET') return send(200, [...s.gallery].sort((a, b) => a.sortOrder - b.sortOrder)), true;
    if (method === 'POST') {
      const up = parseMultipart(c.raw, c.contentType);
      s.lastUpload = up;
      const f = up.fields;
      if (!up.fileBytes) return fail(400, 'VALIDATION_FAILED'), true;
      if (!f.photographer || !f.license || !f.title) return fail(400, 'VALIDATION_FAILED'), true;
      const row = { id: randomUUID(), title: f.title, locationName: f.locationName ?? null, photographer: f.photographer, license: f.license, licenseNote: f.licenseNote ?? null, sourceUrl: f.sourceUrl ?? null, active: true, sortOrder: Number(f.sortOrder ?? 0), lat: null, lng: null, previewUrl: null };
      s.gallery.push(row);
      c.audit('GALLERY_PHOTO_ADDED', 'gallery_photo', row.id);
      return send(201, row), true;
    }
  }
  if ((m = /^admin\/gallery\/([^/]+)$/.exec(path))) {
    const row = s.gallery.find((x) => x.id === m![1]);
    if (!row) return fail(404, 'NOT_FOUND'), true;
    if (method === 'PATCH') {
      Object.assign(row, body);
      c.audit('GALLERY_PHOTO_UPDATED', 'gallery_photo', row.id, body);
      return send(200, row), true;
    }
    if (method === 'DELETE') {
      s.gallery = s.gallery.filter((x) => x !== row);
      c.audit('GALLERY_PHOTO_DELETED', 'gallery_photo', row.id);
      return send(204), true;
    }
  }
  return false;
}

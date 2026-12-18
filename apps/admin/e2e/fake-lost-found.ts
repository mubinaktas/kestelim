import type { Ctx } from './fake-content.ts';

/**
 * Lost & found moderation endpoints of apps/api (K-088, K-126) for the panel e2e tests. State checks mirror
 * lost-found.service.ts (approve/reject only PENDING_REVIEW, remove only open posts, dismiss only PUBLISHED). `[ÖRNEK]` data only.
 */
type Row = Record<string, any> & { id: string };
export type LostFoundState = { posts: Row[] };
export const newLostFoundState = (): LostFoundState => ({ posts: [] });

export function lostFoundPost(over: Partial<Row> & { id: string }): Row {
  return {
    kind: 'LOST',
    category: 'WALLET',
    title: '[ÖRNEK] Kahverengi cüzdan',
    description: '[ÖRNEK] Pazar yerinde düşürdüm.',
    placeText: '[ÖRNEK] Pazar yeri',
    neighborhoodId: null,
    neighborhoodName: null,
    eventDate: new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10),
    publishedAt: null,
    hasContact: false,
    cover: null,
    status: 'PENDING_REVIEW',
    closeReason: null,
    photos: [],
    contactPhone: null,
    moderationReasons: [],
    rejectionReason: null,
    expiresAt: new Date(Date.now() + 60 * 86400e3).toISOString(),
    createdAt: new Date().toISOString(),
    userId: 'u-1',
    openReportCount: 0,
    reports: [],
    ...over,
  };
}

export function handleLostFound(s: LostFoundState, c: Ctx): boolean {
  const { method, path, body, send, fail, query: q } = c;
  if (path === 'admin/lost-found' && method === 'GET') {
    // neighborhoodId is applied like the API since K-118 (before it was accepted and ignored).
    const status = q.get('status');
    const reported = q.get('reported');
    let rows = s.posts.filter((p) => (!status || p.status === status) && (!q.get('kind') || p.kind === q.get('kind')) && (!q.get('category') || p.category === q.get('category')) && (!q.get('neighborhoodId') || p.neighborhoodId === q.get('neighborhoodId')) && (reported !== 'true' || p.openReportCount > 0));
    if (reported === 'true') rows = [...rows].sort((a, b) => b.openReportCount - a.openReportCount);
    const page = Number(q.get('page') ?? 1);
    const limit = Number(q.get('limit') ?? 20);
    return send(200, { items: rows.slice((page - 1) * limit, page * limit), total: rows.length, page, limit }), true;
  }
  const m = /^admin\/lost-found\/([^/]+)(?:\/(approve|reject|remove|dismiss-reports))?$/.exec(path);
  if (!m) return false;
  const row = s.posts.find((p) => p.id === m[1]);
  if (!row) return fail(404, 'NOT_FOUND'), true;
  const now = new Date().toISOString();
  if (!m[2] && method === 'GET') return send(200, row), true;
  if (method !== 'POST') return false;
  const closeReports = () => {
    row.openReportCount = 0;
    for (const r of row.reports) r.reviewedAt ??= now;
  };
  switch (m[2]) {
    case 'approve':
      if (row.status !== 'PENDING_REVIEW') return fail(409, 'LOST_FOUND_NOT_PENDING'), true;
      Object.assign(row, { status: 'PUBLISHED', publishedAt: now, rejectionReason: null });
      closeReports();
      c.audit('LOST_FOUND_APPROVED', 'lost_found_post', row.id);
      return send(200, row), true;
    case 'reject':
      if (typeof body.reason !== 'string' || body.reason.trim().length < 3 || body.reason.length > 300) return fail(400, 'VALIDATION_FAILED'), true;
      if (row.status !== 'PENDING_REVIEW') return fail(409, 'LOST_FOUND_NOT_PENDING'), true;
      Object.assign(row, { status: 'REJECTED', rejectionReason: body.reason.trim(), contactPhone: null });
      closeReports();
      c.audit('LOST_FOUND_REJECTED', 'lost_found_post', row.id, body);
      return send(200, row), true;
    case 'remove':
      if (row.status !== 'PENDING_REVIEW' && row.status !== 'PUBLISHED') return fail(409, 'LOST_FOUND_CLOSED'), true;
      Object.assign(row, { status: 'CLOSED', closeReason: 'REMOVED', contactPhone: null, photos: [] });
      closeReports();
      c.audit('LOST_FOUND_REMOVED', 'lost_found_post', row.id, { note: body.note ?? null });
      return send(200, row), true;
    case 'dismiss-reports':
      if (row.status !== 'PUBLISHED') return fail(409, 'LOST_FOUND_NOT_PUBLISHED'), true;
      closeReports();
      c.audit('LOST_FOUND_REPORTS_DISMISSED', 'lost_found_post', row.id);
      return send(200, row), true;
  }
  return false;
}

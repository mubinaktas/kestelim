import { randomUUID } from 'node:crypto';
import type { Ctx } from './fake-content.ts';

/**
 * Notification centre endpoints of apps/api (K-036) for the panel e2e tests. Mirrors validateTarget / canSend of
 * campaign-rules.ts and the 30-day schedule window. The audience size is fixed test data (`stats`). `[ÖRNEK]` only.
 */
type Row = Record<string, any> & { id: string };
export type NotificationState = { campaigns: Row[]; stats: { usersTargeted: number; usersOptedOut: number; usersNoDevice: number; devicesTargeted: number }; previews: Row[] };
export const newNotificationState = (): NotificationState => ({ campaigns: [], stats: { usersTargeted: 120, usersOptedOut: 15, usersNoDevice: 5, devicesTargeted: 110 }, previews: [] });

const ADMINS = ['ADMIN', 'SUPER_ADMIN'];
function invalid(b: any): boolean {
  const hasN = !!b.neighborhoodIds?.length;
  const hasU = !!b.userIds?.length;
  const hasUnit = !!b.unitId;
  if (b.audience === 'ALL' && (hasN || hasU || hasUnit)) return true;
  if (b.audience === 'NEIGHBORHOODS' && (!hasN || hasU || hasUnit)) return true;
  if (b.audience === 'UNIT_APPOINTMENTS' && (!hasUnit || hasN || hasU || !(Date.parse(b.windowTo) > Date.parse(b.windowFrom)))) return true;
  if (b.category === 'APPOINTMENT' && b.audience !== 'UNIT_APPOINTMENTS') return true;
  if (b.audience === 'UNIT_APPOINTMENTS' && b.category !== 'APPOINTMENT' && b.category !== 'EMERGENCY') return true;
  return false;
}

export function handleNotifications(s: NotificationState, c: Ctx, staff: { role: string; unitIds: string[] }): boolean {
  const { method, path, body, send, fail, query: q } = c;
  const canSend = (b: any) => {
    if (b.category === 'EMERGENCY' && !ADMINS.includes(staff.role)) return false;
    if (b.audience === 'USERS') return ADMINS.includes(staff.role);
    if (b.audience === 'UNIT_APPOINTMENTS') return ['UNIT_MANAGER', ...ADMINS].includes(staff.role) && (ADMINS.includes(staff.role) || staff.unitIds.includes(b.unitId));
    return ['CONTENT_EDITOR', ...ADMINS].includes(staff.role);
  };
  const visible = (r: Row) => staff.role !== 'UNIT_MANAGER' || (r.unitId && staff.unitIds.includes(r.unitId));
  if (path === 'admin/notifications/preview' && method === 'POST') {
    if (invalid(body)) return fail(422, 'PUSH_AUDIENCE_INVALID'), true;
    if (!canSend(body)) return fail(403, 'FORBIDDEN'), true;
    s.previews.push(body);
    return send(200, s.stats), true;
  }
  if (path === 'admin/notifications') {
    if (method === 'POST') {
      if (invalid(body)) return fail(422, 'PUSH_AUDIENCE_INVALID'), true;
      if (!canSend(body)) return fail(403, 'FORBIDDEN'), true;
      const at = body.scheduledAt ? Date.parse(body.scheduledAt) : Date.now();
      if (at < Date.now() - 60_000 || at > Date.now() + 30 * 86400e3) return fail(422, 'PUSH_SCHEDULE_INVALID'), true;
      const now = new Date().toISOString();
      const sendNow = !body.scheduledAt;
      const row: Row = {
        id: randomUUID(), title: body.title, body: body.body, category: body.category, audience: body.audience, neighborhoodIds: body.neighborhoodIds ?? [], userCount: body.userIds?.length ?? 0,
        unitId: body.unitId ?? null, windowFrom: body.windowFrom ?? null, windowTo: body.windowTo ?? null, linkType: body.linkType ?? null, linkId: null,
        status: sendNow ? 'SENT' : 'SCHEDULED', scheduledAt: new Date(at).toISOString(), startedAt: sendNow ? now : null, finishedAt: sendNow ? now : null, cancelledAt: null, createdById: 'me', createdAt: now,
        report: sendNow ? { ...s.stats, sent: s.stats.devicesTargeted - 2, invalidTokens: 2, batches: 1, attempts: 1, lastError: null } : { usersTargeted: 0, usersOptedOut: 0, usersNoDevice: 0, devicesTargeted: 0, sent: 0, invalidTokens: 0, batches: 0, attempts: 0, lastError: null },
      };
      s.campaigns.unshift(row);
      c.audit('PUSH_CAMPAIGN_CREATED', 'push_campaign', row.id, body);
      return send(201, row), true;
    }
    const rows = s.campaigns.filter((r) => visible(r) && (!q.get('status') || r.status === q.get('status')));
    const page = Number(q.get('page') ?? 1);
    const size = Number(q.get('pageSize') ?? 20);
    return send(200, { total: rows.length, page, pageSize: size, items: rows.slice((page - 1) * size, page * size) }), true;
  }
  const m = /^admin\/notifications\/([^/]+)(\/cancel)?$/.exec(path);
  if (!m) return false;
  const row = s.campaigns.find((r) => r.id === m[1]);
  if (!row || !visible(row)) return fail(404, 'NOT_FOUND'), true;
  if (!m[2] && method === 'GET') return send(200, row), true;
  if (m[2] && method === 'POST') {
    if (!canSend(row)) return fail(403, 'FORBIDDEN'), true;
    if (row.status !== 'SCHEDULED' && row.status !== 'SENDING') return fail(409, 'PUSH_CAMPAIGN_NOT_CANCELLABLE'), true;
    Object.assign(row, { status: 'CANCELLED', cancelledAt: new Date().toISOString(), finishedAt: new Date().toISOString() });
    c.audit('PUSH_CAMPAIGN_CANCELLED', 'push_campaign', row.id);
    return send(200, row), true;
  }
  return false;
}

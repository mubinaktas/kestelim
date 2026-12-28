/**
 * Complaint panel helpers (K-041…K-048, K-076). Types follow apps/api complaint-admin.views.ts; the workflow
 * mirrors apps/api complaint-status.ts so the panel only offers moves the API accepts.
 */

export const STATUSES = ['RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED', 'REOPENED'] as const;
export type ComplaintStatus = (typeof STATUSES)[number];
export const PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;
export type ComplaintPriority = (typeof PRIORITIES)[number];
export const MODERATION_VIEWS = ['VISIBLE', 'FLAGGED', 'HIDDEN'] as const;
export type ModerationView = (typeof MODERATION_VIEWS)[number];

/** `StaffComplaintView` (dates arrive as ISO strings). */
export type StaffComplaint = {
  id: string;
  trackingNo: string;
  kind: 'COMPLAINT' | 'REQUEST' | 'SUGGESTION';
  channel: 'APP' | 'PHONE' | 'WALK_IN';
  contactName: string | null;
  contactPhone: string | null;
  categoryId: string;
  categoryName: string;
  title: string;
  description: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  unitId: string | null;
  unitName: string | null;
  assigneeId: string | null;
  neighborhoodId: string | null;
  lat: number | null;
  lng: number | null;
  addressText: string | null;
  moderationStatus: 'CLEAN' | 'FLAGGED' | 'APPROVED' | 'HIDDEN';
  moderationReasons: string[];
  slaDueAt: string;
  escalationLevel: number;
  reopenCount: number;
  supportCount: number;
  resolvedAt: string | null;
  closedAt: string | null;
  satisfactionScore: number | null;
  satisfactionNote: string | null;
  duplicateOfId: string | null;
  createdAt: string;
  slaBreached: boolean;
};

export type StaffEvent = {
  id: string;
  type: string;
  actorId: string | null;
  visibleToCitizen: boolean;
  payload: { from?: string; to?: string; text?: string; author?: string; score?: number; reason?: string; [k: string]: unknown };
  createdAt: string;
};

export type StaffPhoto = { id: string; kind: 'CITIZEN' | 'BEFORE' | 'AFTER'; mime: string; url: string | null; scanStatus: string; createdAt: string };

export type StaffComplaintDetail = {
  complaint: StaffComplaint;
  timeline: StaffEvent[];
  photos: StaffPhoto[];
  citizen: { fullName: string | null; phoneE164: string } | null;
};

export type Inbox = { items: StaffComplaint[]; total: number; page: number; pageSize: number };

const TRANSITIONS: Record<ComplaintStatus, readonly ComplaintStatus[]> = {
  RECEIVED: ['TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REJECTED'],
  TRIAGED: ['ASSIGNED', 'IN_PROGRESS', 'REJECTED'],
  ASSIGNED: ['IN_PROGRESS', 'RESOLVED', 'REJECTED'],
  IN_PROGRESS: ['RESOLVED', 'REJECTED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: [],
  REJECTED: [],
  REOPENED: ['TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'],
};

export function nextStatuses(from: ComplaintStatus): readonly ComplaintStatus[] {
  return TRANSITIONS[from] ?? [];
}

/** RESOLVED and REJECTED need an explanation for the citizen (API: COMPLAINT_MESSAGE_REQUIRED). */
export function needsMessage(to: ComplaintStatus): boolean {
  return to === 'RESOLVED' || to === 'REJECTED';
}

const OPEN: readonly ComplaintStatus[] = ['RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'];
export function isOpen(s: ComplaintStatus): boolean {
  return OPEN.includes(s);
}

/** Inbox filters from the address bar → API query (unknown values dropped, so a bad link shows everything instead of a 400). */
export type InboxFilters = {
  moderation: ModerationView;
  status?: ComplaintStatus;
  categoryId?: string;
  neighborhoodId?: string;
  priority?: ComplaintPriority;
  slaBreached?: boolean;
  q?: string;
  page: number;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');

export function parseFilters(sp: Record<string, string | string[] | undefined>, { manager }: { manager: boolean }): InboxFilters {
  const mod = one(sp.moderation) as ModerationView;
  const status = one(sp.status) as ComplaintStatus;
  const priority = one(sp.priority) as ComplaintPriority;
  const q = one(sp.q).slice(0, 100);
  const page = Number(one(sp.page));
  const f: InboxFilters = {
    moderation: manager && MODERATION_VIEWS.includes(mod) ? mod : 'VISIBLE',
    page: Number.isInteger(page) && page > 0 && page < 10000 ? page : 1,
  };
  if (STATUSES.includes(status)) f.status = status;
  if (PRIORITIES.includes(priority)) f.priority = priority;
  if (UUID.test(one(sp.category))) f.categoryId = one(sp.category);
  if (UUID.test(one(sp.neighborhood))) f.neighborhoodId = one(sp.neighborhood);
  if (one(sp.sla) === '1') f.slaBreached = true;
  if (q) f.q = q;
  return f;
}

/** Filters → address bar (short names, only what is set). `page` 1 is left out. */
export function filtersToSearch(f: InboxFilters, patch: Partial<InboxFilters> = {}): string {
  const x = { ...f, ...patch };
  const p = new URLSearchParams();
  if (x.moderation !== 'VISIBLE') p.set('moderation', x.moderation);
  if (x.status) p.set('status', x.status);
  if (x.categoryId) p.set('category', x.categoryId);
  if (x.neighborhoodId) p.set('neighborhood', x.neighborhoodId);
  if (x.priority) p.set('priority', x.priority);
  if (x.slaBreached) p.set('sla', '1');
  if (x.q) p.set('q', x.q);
  if (x.page > 1) p.set('page', String(x.page));
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** Filters → API query for GET /admin/complaints. */
export function filtersToApi(f: InboxFilters, pageSize = 25): Record<string, string | number | boolean | undefined> {
  return {
    moderation: f.moderation,
    status: f.status,
    categoryId: f.categoryId,
    neighborhoodId: f.neighborhoodId,
    priority: f.priority,
    slaBreached: f.slaBreached ? true : undefined,
    q: f.q,
    page: f.page,
    pageSize,
  };
}

export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
}

export type SlaState = { kind: 'none' } | { kind: 'breached'; hours: number } | { kind: 'due'; hours: number; soon: boolean };

/** Time against the SLA, in whole hours (rounded away from zero so "0 sa" never shows). Closed work has none. */
export function slaState(c: Pick<StaffComplaint, 'status' | 'slaDueAt'>, now: number = Date.now()): SlaState {
  if (!isOpen(c.status)) return { kind: 'none' };
  const diff = Date.parse(c.slaDueAt) - now;
  if (Number.isNaN(diff)) return { kind: 'none' };
  const hours = Math.max(1, Math.ceil(Math.abs(diff) / 3_600_000));
  return diff < 0 ? { kind: 'breached', hours } : { kind: 'due', hours, soon: diff < 24 * 3_600_000 };
}

/** Tracking number as typed (`kst-2026-123`, spaces) → canonical `KST-2026-000123`, or null. */
export function normalizeTrackingNo(raw: string): string | null {
  const m = /^\s*KST[\s-]*(\d{4})[\s-]*(\d{1,6})\s*$/i.exec(raw);
  return m ? `KST-${m[1]}-${m[2].padStart(6, '0')}` : null;
}

/** Turkish mobile shown as `0555 123 45 67` (E.164 `+905551234567`); anything else unchanged. */
export function formatPhone(e164: string | null | undefined): string {
  if (!e164) return '';
  const m = /^\+90(5\d{2})(\d{3})(\d{2})(\d{2})$/.exec(e164);
  return m ? `0${m[1]} ${m[2]} ${m[3]} ${m[4]}` : e164;
}

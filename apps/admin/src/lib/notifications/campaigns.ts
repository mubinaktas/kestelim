/**
 * Notification centre (apps/api push-campaigns, K-036; panel K-145). Pure helpers mirroring campaign-rules.ts:
 * which audiences and categories a role may choose, the composer checks and the request body.
 */
export type CampaignStatus = 'SCHEDULED' | 'SENDING' | 'SENT' | 'CANCELLED' | 'FAILED';
export type Audience = 'ALL' | 'NEIGHBORHOODS' | 'USERS' | 'UNIT_APPOINTMENTS';
export type Category = 'ANNOUNCEMENT' | 'OUTAGE' | 'EVENT' | 'MARKET_DAY' | 'PHARMACY' | 'APPOINTMENT' | 'EMERGENCY';
export type AudienceStats = { usersTargeted: number; usersOptedOut: number; usersNoDevice: number; devicesTargeted: number };
export type Campaign = {
  id: string;
  title: string;
  body: string;
  category: Category;
  audience: Audience;
  neighborhoodIds: string[];
  userCount: number;
  unitId: string | null;
  windowFrom: string | null;
  windowTo: string | null;
  linkType: string | null;
  linkId: string | null;
  status: CampaignStatus;
  scheduledAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  cancelledAt: string | null;
  createdById: string | null;
  createdAt: string;
  report: AudienceStats & { sent: number; invalidTokens: number; batches: number; attempts: number; lastError: string | null };
};
export type CampaignList = { total: number; page: number; pageSize: number; items: Campaign[] };

export const STATUSES: readonly CampaignStatus[] = ['SCHEDULED', 'SENDING', 'SENT', 'CANCELLED', 'FAILED'];
export const LINK_TYPES = ['announcement', 'event', 'market', 'pharmacy', 'appointments', 'emergency'] as const;
const ADMINS = ['ADMIN', 'SUPER_ADMIN'];
const DISTRICT = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'];
const UNIT = ['UNIT_MANAGER', 'ADMIN', 'SUPER_ADMIN'];

/**
 * Audiences offered in the composer. `USERS` (hand-picked citizens, admins only in the API) is not offered: the
 * panel has no citizen search, and typing account ids by hand is error-prone (K-145).
 */
export function audiencesFor(role: string): Audience[] {
  const out: Audience[] = [];
  if (DISTRICT.includes(role)) out.push('ALL', 'NEIGHBORHOODS');
  if (UNIT.includes(role)) out.push('UNIT_APPOINTMENTS');
  return out;
}

/** Appointment notices only to appointment holders; emergency (ignores people's settings) only from administrators. */
export function categoriesFor(role: string, audience: Audience): Category[] {
  const base: Category[] = audience === 'UNIT_APPOINTMENTS' ? ['APPOINTMENT'] : ['ANNOUNCEMENT', 'OUTAGE', 'EVENT', 'MARKET_DAY', 'PHARMACY'];
  return ADMINS.includes(role) ? [...base, 'EMERGENCY'] : base;
}

export const TITLE_MAX = 65;
export const BODY_MAX = 240;
const DAY = 24 * 3600 * 1000;

export type Draft = {
  audience: Audience;
  category: Category;
  neighborhoodIds: string[];
  unitId: string;
  /** Istanbul days `YYYY-MM-DD`, inclusive. */
  windowFromDay: string;
  windowToDay: string;
  title: string;
  body: string;
  linkType: string;
  /** null = send now. */
  scheduledAt: string | null;
};

export type DraftProblem = 'NEIGHBORHOODS' | 'UNIT' | 'WINDOW' | 'WINDOW_TOO_LONG' | 'TITLE' | 'BODY' | 'SCHEDULE_PAST' | 'SCHEDULE_FAR' | 'SCHEDULE_INVALID' | 'CATEGORY';

const dayStart = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? Date.parse(`${d}T00:00:00+03:00`) : Number.NaN);

/** Target part only (what the preview needs). */
export function checkTarget(d: Draft, role: string): DraftProblem | null {
  if (!categoriesFor(role, d.audience).includes(d.category)) return 'CATEGORY';
  if (d.audience === 'NEIGHBORHOODS' && !d.neighborhoodIds.length) return 'NEIGHBORHOODS';
  if (d.audience === 'UNIT_APPOINTMENTS') {
    if (!d.unitId) return 'UNIT';
    const from = dayStart(d.windowFromDay);
    const to = dayStart(d.windowToDay);
    if (Number.isNaN(from) || Number.isNaN(to) || to < from) return 'WINDOW';
    if (to + DAY - from > 31 * DAY) return 'WINDOW_TOO_LONG';
  }
  return null;
}

export function checkDraft(d: Draft, role: string, now: number = Date.now()): DraftProblem | null {
  const target = checkTarget(d, role);
  if (target) return target;
  const title = d.title.trim();
  const body = d.body.trim();
  if (title.length < 3 || title.length > TITLE_MAX) return 'TITLE';
  if (body.length < 3 || body.length > BODY_MAX) return 'BODY';
  if (d.scheduledAt !== null) {
    const at = Date.parse(d.scheduledAt);
    if (Number.isNaN(at)) return 'SCHEDULE_INVALID';
    if (at < now) return 'SCHEDULE_PAST';
    if (at > now + 30 * DAY) return 'SCHEDULE_FAR';
  }
  return null;
}

/** Body of `POST /admin/notifications/preview`: each audience carries only its own selector (validateTarget). */
export function targetBody(d: Draft): Record<string, unknown> {
  const out: Record<string, unknown> = { category: d.category, audience: d.audience };
  if (d.audience === 'NEIGHBORHOODS') out.neighborhoodIds = d.neighborhoodIds;
  if (d.audience === 'UNIT_APPOINTMENTS') {
    out.unitId = d.unitId;
    out.windowFrom = new Date(dayStart(d.windowFromDay)).toISOString();
    out.windowTo = new Date(dayStart(d.windowToDay) + DAY).toISOString();
  }
  return out;
}

export function campaignBody(d: Draft): Record<string, unknown> {
  return {
    ...targetBody(d),
    title: d.title.trim(),
    body: d.body.trim(),
    ...(d.linkType ? { linkType: d.linkType } : {}),
    ...(d.scheduledAt ? { scheduledAt: d.scheduledAt } : {}),
  };
}

/** Same target as when the preview was taken? (a changed target makes the shown count stale). */
export const targetKey = (d: Draft): string => JSON.stringify(targetBody(d));

export const isCancellable = (s: CampaignStatus): boolean => s === 'SCHEDULED' || s === 'SENDING';

/** People reached = targeted − opted out − without a device (never below 0). */
export const reachable = (s: AudienceStats): number => Math.max(0, s.usersTargeted - s.usersOptedOut - s.usersNoDevice);

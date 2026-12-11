import type { PushAudience, PushCategory } from '../../generated/prisma/client';
import type { NotificationTopic } from '../../account/notification-settings';
import { canAccessUnit, Principal } from '../../authz/principal';
import type { ErrorCode } from '../../common/messages.tr';
import type { Role } from '../../auth/auth.types';

/**
 * Which notification setting gates each campaign category (docs/KARARLAR.md K-029, K-036).
 * `null` = cannot be turned off (emergency / disaster alerts).
 */
export const CATEGORY_TOPIC: Record<PushCategory, NotificationTopic | null> = {
  ANNOUNCEMENT: 'announcements',
  OUTAGE: 'outages',
  EVENT: 'events',
  MARKET_DAY: 'marketDay',
  PHARMACY: 'pharmacyMorning',
  APPOINTMENT: 'appointmentReminders',
  EMERGENCY: null,
};

/** Roles that may open the notification centre at all. */
export const CAMPAIGN_ROLES: readonly Role[] = ['CONTENT_EDITOR', 'UNIT_MANAGER', 'ADMIN', 'SUPER_ADMIN'];

const ADMINS: readonly Role[] = ['ADMIN', 'SUPER_ADMIN'];
const DISTRICT_SENDERS: readonly Role[] = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'];
const UNIT_SENDERS: readonly Role[] = ['UNIT_MANAGER', 'ADMIN', 'SUPER_ADMIN'];

/** FCM multicast accepts at most 500 tokens per request. */
export const PUSH_BATCH_TOKENS = 500;
/** Users loaded per audience page. */
export const AUDIENCE_PAGE_USERS = 500;
/** Scheduling horizon. */
export const MAX_SCHEDULE_AHEAD_MS = 30 * 24 * 3_600_000;
/** A SENDING campaign whose heartbeat is older than this is taken over by another run. */
export const STALE_HEARTBEAT_MS = 5 * 60_000;
/** After this many started runs a campaign that keeps failing is marked FAILED. */
export const MAX_ATTEMPTS = 3;

export interface CampaignTarget {
  category: PushCategory;
  audience: PushAudience;
  neighborhoodIds?: string[];
  userIds?: string[];
  unitId?: string;
  windowFrom?: Date;
  windowTo?: Date;
}

/** Shape check: each audience needs exactly its own selector. */
export function validateTarget(t: CampaignTarget): ErrorCode | null {
  const hasN = !!t.neighborhoodIds?.length;
  const hasU = !!t.userIds?.length;
  const hasUnit = !!t.unitId;
  switch (t.audience) {
    case 'ALL':
      if (hasN || hasU || hasUnit) return 'PUSH_AUDIENCE_INVALID';
      break;
    case 'NEIGHBORHOODS':
      if (!hasN || hasU || hasUnit) return 'PUSH_AUDIENCE_INVALID';
      break;
    case 'USERS':
      if (!hasU || hasN || hasUnit) return 'PUSH_AUDIENCE_INVALID';
      break;
    case 'UNIT_APPOINTMENTS':
      if (!hasUnit || hasN || hasU || !t.windowFrom || !t.windowTo || t.windowFrom >= t.windowTo) return 'PUSH_AUDIENCE_INVALID';
      if (t.windowTo.getTime() - t.windowFrom.getTime() > 31 * 24 * 3_600_000) return 'PUSH_AUDIENCE_INVALID';
      break;
  }
  // Appointment notices go only to people who hold an appointment, never district-wide.
  if (t.category === 'APPOINTMENT' && t.audience !== 'UNIT_APPOINTMENTS') return 'PUSH_AUDIENCE_INVALID';
  if (t.audience === 'UNIT_APPOINTMENTS' && t.category !== 'APPOINTMENT' && t.category !== 'EMERGENCY') {
    return 'PUSH_AUDIENCE_INVALID';
  }
  return null;
}

/**
 * Who may send what (K-036):
 * - EMERGENCY bypasses everyone's settings → ADMIN / SUPER_ADMIN only.
 * - USERS (hand-picked people) → ADMIN / SUPER_ADMIN only.
 * - ALL / NEIGHBORHOODS → CONTENT_EDITOR, ADMIN, SUPER_ADMIN.
 * - UNIT_APPOINTMENTS → UNIT_MANAGER of that unit, ADMIN, SUPER_ADMIN.
 */
export function canSend(p: Principal, t: CampaignTarget): boolean {
  if (p.audience !== 'staff') return false;
  if (t.category === 'EMERGENCY' && !ADMINS.includes(p.role)) return false;
  switch (t.audience) {
    case 'USERS':
      return ADMINS.includes(p.role);
    case 'ALL':
    case 'NEIGHBORHOODS':
      return DISTRICT_SENDERS.includes(p.role);
    case 'UNIT_APPOINTMENTS':
      return UNIT_SENDERS.includes(p.role) && !!t.unitId && canAccessUnit(p, t.unitId);
  }
}

/** Campaigns the caller may see: district-level roles see all, unit managers their units' only. */
export function campaignUnitFilter(p: Principal): readonly string[] | null {
  if (p.audience === 'staff' && DISTRICT_SENDERS.includes(p.role)) return null;
  if (p.audience === 'staff' && p.role === 'UNIT_MANAGER') return p.unitIds;
  return [];
}

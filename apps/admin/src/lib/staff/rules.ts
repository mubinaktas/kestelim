/**
 * Staff management rules mirrored from the API (K-030) so the panel only offers what the API will accept.
 * The API remains the authority; these only shape the forms.
 */
import { isRole, ROLES, type Role } from '../nav/menu.ts';

/** `view()` in apps/api/src/staff-auth/staff-admin.service.ts. */
export type StaffRow = {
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

const ADMIN_ASSIGNABLE: readonly Role[] = ['STAFF', 'UNIT_MANAGER', 'CONTENT_EDITOR', 'LIBRARY_STAFF'];

/** Roles the actor may give: ADMIN up to non-admin roles, SUPER_ADMIN any. */
export function assignableRoles(actorRole: string): Role[] {
  if (actorRole === 'SUPER_ADMIN') return [...ROLES];
  if (actorRole === 'ADMIN') return [...ADMIN_ASSIGNABLE];
  return [];
}

/** ADMIN cannot touch administrators; nobody manages their own role/status (they use Hesabım). */
export function canManage(actorRole: string, actorId: string, target: Pick<StaffRow, 'id' | 'role'>): boolean {
  if (target.id === actorId) return false;
  if (!isRole(target.role)) return false;
  return assignableRoles(actorRole).includes(target.role);
}

/** Roles whose work is tied to units (K-026). Administrators see all units; content editors work ilçe-wide. */
export function needsUnits(role: string): boolean {
  return role === 'STAFF' || role === 'UNIT_MANAGER' || role === 'LIBRARY_STAFF';
}

export type Badge = { key: 'suspended' | 'locked' | 'no2fa' | 'mustChange' | 'active'; tone: 'error' | 'warning' | 'neutral' | 'success' };

/** Status shown as text + icon, never colour alone (CLAUDE.md §9). Most urgent first. */
export function staffBadges(s: Pick<StaffRow, 'status' | 'locked' | 'totpEnabled' | 'mustChangePassword'>): Badge[] {
  const out: Badge[] = [];
  if (s.status !== 'ACTIVE') out.push({ key: 'suspended', tone: 'error' });
  if (s.locked) out.push({ key: 'locked', tone: 'warning' });
  if (!s.totpEnabled) out.push({ key: 'no2fa', tone: 'neutral' });
  if (s.mustChangePassword) out.push({ key: 'mustChange', tone: 'neutral' });
  if (!out.length) out.push({ key: 'active', tone: 'success' });
  return out;
}

/** Fields that changed, so PATCH sends only what the admin touched (each change is audited on the API). */
export function staffPatch(
  before: Pick<StaffRow, 'fullName' | 'role' | 'status' | 'unitIds'>,
  after: { fullName: string; role: string; status: string; unitIds: string[] },
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if ((before.fullName ?? '') !== after.fullName.trim()) patch.fullName = after.fullName.trim();
  if (before.role !== after.role) patch.role = after.role;
  if (before.status !== after.status) patch.status = after.status;
  const a = [...before.unitIds].sort().join(',');
  const b = [...new Set(after.unitIds)].sort();
  if (a !== b.join(',')) patch.unitIds = b;
  return patch;
}

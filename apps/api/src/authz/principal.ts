import type { Role } from '../auth/auth.types';

/** Which login path issued the access token (docs/KARARLAR.md K-020, K-026). */
export type TokenAudience = 'citizen' | 'staff';

/** The authenticated caller, attached to the request by AuthGuard. */
export interface Principal {
  userId: string;
  role: Role;
  audience: TokenAudience;
  deviceId: string | null;
  /** Units the caller is a member of (staff_members). Empty for citizens. */
  unitIds: readonly string[];
}

/** Panel roles. CITIZEN never gets a staff token. */
export const STAFF_ROLES: readonly Role[] = ['STAFF', 'UNIT_MANAGER', 'CONTENT_EDITOR', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'];

/** Roles that see every unit; everyone else is limited to their staff_members rows. */
const ALL_UNITS_ROLES: readonly Role[] = ['ADMIN', 'SUPER_ADMIN'];

/** Roles that may act on unit-scoped data (appointments, complaints) at all. */
const UNIT_DATA_ROLES: readonly Role[] = ['STAFF', 'UNIT_MANAGER', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'];

export function hasAllUnitsAccess(p: Principal): boolean {
  return p.audience === 'staff' && ALL_UNITS_ROLES.includes(p.role);
}

/** STAFF/UNIT_MANAGER/LIBRARY_STAFF: only their own units. ADMIN/SUPER_ADMIN: all. Others: none. */
export function canAccessUnit(p: Principal, unitId: string): boolean {
  if (p.audience !== 'staff' || !UNIT_DATA_ROLES.includes(p.role)) return false;
  return hasAllUnitsAccess(p) || p.unitIds.includes(unitId);
}

/**
 * For list queries: `null` = no unit filter (all units), otherwise the allowed unit ids
 * (possibly empty → the query must return nothing).
 */
export function unitFilter(p: Principal): readonly string[] | null {
  if (hasAllUnitsAccess(p)) return null;
  if (p.audience !== 'staff' || !UNIT_DATA_ROLES.includes(p.role)) return [];
  return p.unitIds;
}

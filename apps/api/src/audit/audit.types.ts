/**
 * One row of audit_logs (CLAUDE.md §4, §8.2): who did what to which record, from where.
 * The table is append-only at the database level (triggers in the init migration).
 */
export interface AuditEntry {
  /** Staff user who acted; null for anonymous events such as a failed login for an unknown e-mail. */
  actorId: string | null;
  action: AuditAction;
  entity: string;
  entityId: string | null;
  /** What changed ({ before, after }) or event details. Never passwords, codes or secrets. */
  diff?: Record<string, unknown> | null;
  ip?: string | null;
  userAgent?: string | null;
}

export const AUDIT_ACTIONS = [
  'STAFF_INVITED',
  'STAFF_ENROLLED',
  'STAFF_LOGIN',
  'STAFF_LOGIN_FAILED',
  'STAFF_LOCKED',
  'STAFF_LOGOUT',
  'PHARMACY_CREATED',
  'PHARMACY_UPDATED',
  'DUTY_SHIFT_SAVED',
  'DUTY_SHIFT_UPDATED',
  'DUTY_SHIFT_DELETED',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/** Where a request came from, for audit rows. */
export interface RequestMeta {
  ip: string | null;
  userAgent: string | null;
}

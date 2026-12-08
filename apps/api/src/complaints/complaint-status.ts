import type { ComplaintStatus } from './complaint.types';

/**
 * Staff-driven workflow (CLAUDE.md §4): RECEIVED → TRIAGED → ASSIGNED → IN_PROGRESS → RESOLVED → CLOSED,
 * plus REJECTED and REOPENED. Citizens only ever move RESOLVED → REOPENED (reopen) or
 * RESOLVED → CLOSED (rating); those go through dedicated service methods.
 */
const STAFF_TRANSITIONS: Record<ComplaintStatus, readonly ComplaintStatus[]> = {
  RECEIVED: ['TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REJECTED'],
  TRIAGED: ['ASSIGNED', 'IN_PROGRESS', 'REJECTED'],
  ASSIGNED: ['IN_PROGRESS', 'RESOLVED', 'REJECTED'],
  IN_PROGRESS: ['RESOLVED', 'REJECTED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: [],
  REJECTED: [],
  REOPENED: ['TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'],
};

export function canStaffTransition(from: ComplaintStatus, to: ComplaintStatus): boolean {
  return STAFF_TRANSITIONS[from].includes(to);
}

/** No further work is expected; SLA timers stop. */
export const TERMINAL_STATUSES: readonly ComplaintStatus[] = ['CLOSED', 'REJECTED'];

/** Waiting for the municipality: these count against the SLA. */
export const OPEN_STATUSES: readonly ComplaintStatus[] = ['RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'];

export function isOpen(status: ComplaintStatus): boolean {
  return OPEN_STATUSES.includes(status);
}

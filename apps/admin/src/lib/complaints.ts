export const STATUSES = ['RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED', 'REOPENED'] as const;
export type Status = (typeof STATUSES)[number];

/** Mirror of the API's staff transition table (apps/api complaint-status.ts); the API stays the authority. */
export const NEXT: Record<Status, readonly Status[]> = {
  RECEIVED: ['TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REJECTED'],
  TRIAGED: ['ASSIGNED', 'IN_PROGRESS', 'REJECTED'],
  ASSIGNED: ['IN_PROGRESS', 'RESOLVED', 'REJECTED'],
  IN_PROGRESS: ['RESOLVED', 'REJECTED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: [],
  REJECTED: [],
  REOPENED: ['TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'],
};

export type Complaint = {
  id: string;
  trackingNo: string;
  kind: 'COMPLAINT' | 'REQUEST' | 'SUGGESTION';
  channel: 'APP' | 'PHONE' | 'WALK_IN';
  contactName: string | null;
  contactPhone: string | null;
  categoryName: string;
  title: string;
  description: string;
  status: Status;
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  unitId: string | null;
  unitName: string | null;
  assigneeId: string | null;
  addressText: string | null;
  moderationStatus: 'CLEAN' | 'FLAGGED' | 'APPROVED' | 'HIDDEN';
  moderationReasons: string[];
  slaDueAt: string;
  slaBreached: boolean;
  supportCount: number;
  createdAt: string;
};

export type TimelineEvent = {
  id: string;
  type: string;
  visibleToCitizen: boolean;
  payload: { from?: string; to?: string; text?: string; author?: string; [k: string]: unknown };
  createdAt: string;
};

export type Inbox = { items: Complaint[]; total: number; page: number; pageSize: number };
export type Detail = {
  complaint: Complaint;
  timeline: TimelineEvent[];
  citizen: { fullName: string | null; phoneE164: string } | null;
};

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Istanbul' });

export type Unit = { id: string; name: string };
export type StaffMember = { id: string; fullName: string | null; email: string | null; role: string; unitIds: string[]; status: string };
export const PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;

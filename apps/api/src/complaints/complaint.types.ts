/** Domain types for complaints — independent of Prisma so services are unit-testable. */

export const COMPLAINT_KINDS = ['COMPLAINT', 'REQUEST', 'SUGGESTION'] as const;
export type ComplaintKind = (typeof COMPLAINT_KINDS)[number];

export const COMPLAINT_STATUSES = [
  'RECEIVED',
  'TRIAGED',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
  'REJECTED',
  'REOPENED',
] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const COMPLAINT_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;
export type ComplaintPriority = (typeof COMPLAINT_PRIORITIES)[number];

export type ModerationStatus = 'CLEAN' | 'FLAGGED' | 'APPROVED' | 'HIDDEN';

export type ComplaintEventType =
  | 'CREATED'
  | 'ASSIGNED'
  | 'STATUS_CHANGED'
  | 'COMMENT'
  | 'ESCALATED'
  | 'REOPENED'
  | 'RATED'
  | 'MERGED'
  | 'MEDIA_ADDED'
  | 'MODERATED'
  | 'SUPPORTED'
  | 'PRIORITY_CHANGED';

/** Who wrote an event, as shown to the citizen (staff names/ids are never exposed). */
export type EventAuthor = 'CITIZEN' | 'MUNICIPALITY' | 'SYSTEM';

export interface ComplaintCategoryRecord {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  defaultUnitId: string | null;
  slaHours: number;
  acceptsSubmissions: boolean;
  redirectAgency: string | null;
  redirectPhone: string | null;
  redirectNote: string | null;
  sortOrder: number;
  active: boolean;
}

export type ComplaintChannel = 'APP' | 'PHONE' | 'WALK_IN';

export interface ComplaintRecord {
  id: string;
  trackingNo: string;
  userId: string | null;
  kind: ComplaintKind;
  channel: ComplaintChannel;
  enteredById: string | null;
  /** Phone / walk-in complaints of citizens without an app account; staff-only. */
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
  isPublic: boolean;
  moderationStatus: ModerationStatus;
  moderationReasons: string[];
  slaDueAt: Date;
  escalationLevel: number;
  reopenCount: number;
  supportCount: number;
  resolvedAt: Date | null;
  closedAt: Date | null;
  satisfactionScore: number | null;
  satisfactionNote: string | null;
  duplicateOfId: string | null;
  /** In-app notification marker (K-082): last notified change vs. when the citizen last opened it. */
  citizenUpdateAt: Date | null;
  citizenSeenAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Event payload. Citizen-visible events only ever carry the whitelisted keys below; anything
 * staff-internal (assignee, internal note) goes into events with visibleToCitizen = false.
 */
export interface ComplaintEventPayload {
  from?: ComplaintStatus;
  to?: ComplaintStatus;
  text?: string;
  author?: EventAuthor;
  score?: number;
  reason?: string;
  [key: string]: unknown;
}

export interface ComplaintEventRecord {
  id: string;
  complaintId: string;
  actorId: string | null;
  type: ComplaintEventType;
  payload: ComplaintEventPayload;
  visibleToCitizen: boolean;
  createdAt: Date;
}

export interface NewComplaintEvent {
  actorId: string | null;
  type: ComplaintEventType;
  payload: ComplaintEventPayload;
  visibleToCitizen: boolean;
}

export type ComplaintMediaKind = 'CITIZEN' | 'BEFORE' | 'AFTER';
export type MediaScanStatus = 'PENDING' | 'CLEAN' | 'INFECTED' | 'FAILED' | 'UNSCANNED';

export interface ComplaintMediaRecord {
  id: string;
  complaintId: string;
  kind: ComplaintMediaKind;
  fileKey: string;
  /** JPEG thumbnail written by the media job (K-081); null until processed or for WebP. */
  thumbKey: string | null;
  mime: string;
  size: number;
  width: number | null;
  height: number | null;
  scanStatus: MediaScanStatus;
  uploadedBy: string | null;
  createdAt: Date;
}

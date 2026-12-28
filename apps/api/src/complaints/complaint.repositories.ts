import type {
  ComplaintChannel,
  ComplaintMediaKind,
  ComplaintMediaRecord,
  ComplaintCategoryRecord,
  ComplaintEventRecord,
  ComplaintKind,
  ComplaintRecord,
  ComplaintStatus,
  NewComplaintEvent,
} from './complaint.types';

// Abstract class doubles as the Nest DI token; Prisma implementation in ./prisma,
// in-memory one (for tests) in ./testing.

export interface NewComplaint {
  /** Null for a phone / walk-in complaint of someone without an app account. */
  userId: string | null;
  kind: ComplaintKind;
  channel?: ComplaintChannel;
  enteredById?: string | null;
  contactName?: string | null;
  contactPhone?: string | null;
  categoryId: string;
  title: string;
  description: string;
  unitId: string | null;
  neighborhoodId: string | null;
  lat: number | null;
  lng: number | null;
  addressText: string | null;
  slaDueAt: Date;
  idempotencyKey: string;
  /** Set only when sent without an account (K-279); then it is the retry key. */
  guestKey?: string | null;
  moderationStatus: 'CLEAN' | 'FLAGGED';
  moderationReasons: string[];
}

/** Minimal, non-personal view of an open complaint near a location (duplicate suggestion). */
export interface NearbyComplaint {
  id: string;
  userId: string | null;
  categoryName: string;
  status: ComplaintStatus;
  lat: number;
  lng: number;
  supportCount: number;
  createdAt: Date;
}

export interface NearbyQuery {
  categoryId: string;
  /** Bounding box; the service filters by exact distance afterwards. */
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
  createdSince: Date;
  statuses: readonly ComplaintStatus[];
}

export type ModerationView = 'VISIBLE' | 'FLAGGED' | 'HIDDEN';

export interface StaffInboxFilter {
  /** null = every unit (ADMIN); otherwise only these units (possibly none). */
  unitIds: readonly string[] | null;
  /** Complaints without a unit (category has no default unit) — triage, ADMIN only. */
  includeUnassigned: boolean;
  moderation: ModerationView;
  status?: ComplaintStatus;
  categoryId?: string;
  neighborhoodId?: string;
  priority?: ComplaintRecord['priority'];
  /** Open complaints whose SLA ended before this instant. */
  slaBreachedAt?: Date;
  /** Tracking number (exact) or words in the title (case-insensitive). */
  q?: string;
}

export interface ReportScope {
  unitIds: readonly string[] | null;
  includeUnassigned: boolean;
  createdFrom: Date;
  /** Exclusive. */
  createdTo: Date;
}

/** The few columns reports need — no text, no personal data. */
export interface ReportRow {
  trackingNo: string;
  status: ComplaintStatus;
  priority: ComplaintRecord['priority'];
  categoryId: string;
  unitId: string | null;
  neighborhoodId: string | null;
  createdAt: Date;
  resolvedAt: Date | null;
  slaDueAt: Date;
  satisfactionScore: number | null;
  supportCount: number;
}

/** One complaint on the panel's map: its title (as in the inbox), never its text or who wrote it. */
export interface MapRow {
  id: string;
  trackingNo: string;
  title: string;
  status: ComplaintStatus;
  priority: ComplaintRecord['priority'];
  categoryId: string;
  unitId: string | null;
  neighborhoodId: string | null;
  lat: number | null;
  lng: number | null;
  supportCount: number;
  slaDueAt: Date;
  createdAt: Date;
}

export interface CitizenContact {
  fullName: string | null;
  phoneE164: string;
}

export type ComplaintPatch = Partial<
  Pick<
    ComplaintRecord,
    | 'status'
    | 'priority'
    | 'unitId'
    | 'assigneeId'
    | 'slaDueAt'
    | 'escalationLevel'
    | 'reopenCount'
    | 'resolvedAt'
    | 'closedAt'
    | 'satisfactionScore'
    | 'satisfactionNote'
    | 'moderationStatus'
    | 'duplicateOfId'
  >
>;

export abstract class ComplaintRepository {
  /** Active categories, ordered for display. */
  abstract listCategories(): Promise<ComplaintCategoryRecord[]>;
  abstract findCategory(id: string): Promise<ComplaintCategoryRecord | null>;
  abstract neighborhoodExists(id: string): Promise<boolean>;
  abstract findNeighborhoodByName(name: string): Promise<string | null>;
  /** [key] is the hash that was stored (K-279). */
  abstract findByGuestKey(key: string): Promise<ComplaintRecord | null>;
  /** Active app account with this phone (E.164), to link a phone-channel complaint. */
  abstract findActiveUserIdByPhone(phoneE164: string): Promise<string | null>;

  /**
   * Inserts the complaint with the next KST-<year>-NNNNNN number and its first event in one
   * transaction. Idempotency is per submitter: (enteredById, key) for staff-typed complaints,
   * otherwise (userId, key). On a repeat nothing is written and the existing complaint is
   * returned with created = false.
   */
  abstract create(
    data: NewComplaint,
    trackingYear: number,
    event: NewComplaintEvent,
  ): Promise<{ complaint: ComplaintRecord; created: boolean }>;

  abstract findById(id: string): Promise<ComplaintRecord | null>;
  abstract findByTrackingNo(trackingNo: string): Promise<ComplaintRecord | null>;
  abstract countCreatedByUserSince(userId: string, since: Date): Promise<number>;
  /** Newest first. */
  abstract listByUser(userId: string, page: { skip: number; take: number }): Promise<{ items: ComplaintRecord[]; total: number }>;
  abstract listEvents(complaintId: string, opts: { citizenVisibleOnly: boolean }): Promise<ComplaintEventRecord[]>;
  /** In-app marker (K-082): something the citizen was notified about happened at `at`. */
  abstract markCitizenUpdate(id: string, at: Date): Promise<void>;
  /** The citizen opened the complaint; clears the in-app marker. */
  abstract markCitizenSeen(id: string, at: Date): Promise<void>;

  /**
   * Compare-and-set: applies `patch` only if the complaint is still in `expectedStatus`, and
   * appends `events` in the same transaction. Returns null if the status changed meanwhile
   * (a concurrent staff action), so callers never overwrite each other.
   */
  abstract updateIfStatus(
    id: string,
    expectedStatus: ComplaintStatus,
    patch: ComplaintPatch,
    events: NewComplaintEvent[],
  ): Promise<ComplaintRecord | null>;

  abstract addEvent(complaintId: string, event: NewComplaintEvent): Promise<ComplaintEventRecord>;

  /** Open, non-hidden, non-merged complaints of a category inside the box. */
  abstract findNearby(q: NearbyQuery): Promise<NearbyComplaint[]>;

  /**
   * "Ben de yaşıyorum": records one support per citizen and bumps support_count atomically.
   * Returns the new count, or null if this citizen already supported the complaint.
   */
  abstract addSupport(complaintId: string, userId: string): Promise<number | null>;

  /** Panel inbox: open work first, oldest SLA on top; then finished work, newest first (K-267). */
  abstract listForStaff(
    filter: StaffInboxFilter,
    page: { skip: number; take: number },
  ): Promise<{ items: ComplaintRecord[]; total: number }>;

  /** Contact of the complaint owner for staff who need to call back (null if the account was deleted). */
  abstract citizenContact(userId: string): Promise<CitizenContact | null>;
  /** Display names of panel accounts among `userIds` (timeline "who did this"); citizens and unknown ids are absent. */
  abstract staffNames(userIds: string[]): Promise<Map<string, string | null>>;
  abstract unitExists(unitId: string): Promise<boolean>;
  abstract isStaffOfUnit(userId: string, unitId: string): Promise<boolean>;

  /** Open, non-hidden complaints at `escalationLevel` whose SLA ended before `dueBefore`, oldest first. */
  abstract findOverdue(escalationLevel: number, dueBefore: Date, take: number): Promise<ComplaintRecord[]>;

  /** Compare-and-set on the escalation level (two concurrent sweeps never escalate twice). */
  abstract escalate(
    id: string,
    fromLevel: number,
    toLevel: number,
    event: NewComplaintEvent,
  ): Promise<ComplaintRecord | null>;

  /** RESOLVED complaints resolved before `before`, oldest first. */
  abstract findResolvedBefore(before: Date, take: number): Promise<ComplaintRecord[]>;

  abstract addMedia(
    data: Omit<ComplaintMediaRecord, 'id' | 'scanStatus' | 'createdAt' | 'thumbKey'>,
    event: NewComplaintEvent | null,
  ): Promise<ComplaintMediaRecord>;
  abstract listMedia(complaintId: string): Promise<ComplaintMediaRecord[]>;
  abstract countMedia(complaintId: string, kind: ComplaintMediaKind): Promise<number>;

  /** Non-hidden complaints created in the scope's window, oldest first, at most `take`. */
  abstract reportRows(scope: ReportScope, take: number): Promise<ReportRow[]>;
  /** For the panel's map: reviewed or clean complaints in the scope's window, without merged duplicates, newest first. */
  abstract mapRows(scope: ReportScope, take: number): Promise<MapRow[]>;
  abstract lookupNames(ids: {
    categoryIds: string[];
    unitIds: string[];
    neighborhoodIds: string[];
  }): Promise<{ categories: Map<string, string>; units: Map<string, string>; neighborhoods: Map<string, string> }>;

  /** Which of `complaintIds` this citizen already supported. */
  abstract supportedBy(userId: string, complaintIds: string[]): Promise<Set<string>>;
}

export interface ReplyTemplateRecord {
  id: string;
  title: string;
  body: string;
  unitId: string | null;
  categoryId: string | null;
  active: boolean;
  updatedAt: Date;
}

export abstract class ReplyTemplateRepository {
  /** Active templates of these units plus the shared ones (unit_id null); null = all units. */
  abstract list(unitIds: readonly string[] | null, categoryId?: string): Promise<ReplyTemplateRecord[]>;
  abstract findById(id: string): Promise<ReplyTemplateRecord | null>;
  abstract create(data: Omit<ReplyTemplateRecord, 'id' | 'active' | 'updatedAt'>): Promise<ReplyTemplateRecord>;
  abstract update(id: string, patch: Partial<Pick<ReplyTemplateRecord, 'title' | 'body' | 'categoryId' | 'active'>>): Promise<ReplyTemplateRecord>;
}

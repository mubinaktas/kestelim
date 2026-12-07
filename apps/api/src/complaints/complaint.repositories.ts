import type {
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
  userId: string;
  kind: ComplaintKind;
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

  /**
   * Inserts the complaint with the next KST-<year>-NNNNNN number and its first event in one
   * transaction. If (userId, idempotencyKey) already exists, nothing is written and the
   * existing complaint is returned with created = false.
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
}

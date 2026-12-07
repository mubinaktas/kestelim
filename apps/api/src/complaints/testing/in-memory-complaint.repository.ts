import { randomUUID } from 'node:crypto';
import { ComplaintPatch, ComplaintRepository, NewComplaint } from '../complaint.repositories';
import type {
  ComplaintCategoryRecord,
  ComplaintEventRecord,
  ComplaintRecord,
  ComplaintStatus,
  NewComplaintEvent,
} from '../complaint.types';
import { formatTrackingNo } from '../tracking-no';
import { Clock } from '../../common/clock';

/** Test double with the same guarantees as the Prisma repository (idempotency, CAS updates). */
export class InMemoryComplaintRepository extends ComplaintRepository {
  readonly categories: ComplaintCategoryRecord[] = [];
  readonly complaints: (ComplaintRecord & { idempotencyKey: string | null })[] = [];
  readonly events: ComplaintEventRecord[] = [];
  readonly neighborhoods = new Set<string>();
  readonly units = new Map<string, string>();
  private readonly sequences = new Map<number, number>();

  constructor(private readonly clock: Clock) {
    super();
  }

  addCategory(partial: Partial<ComplaintCategoryRecord> & { name: string }): ComplaintCategoryRecord {
    const c: ComplaintCategoryRecord = {
      id: randomUUID(),
      slug: partial.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: null,
      icon: null,
      defaultUnitId: null,
      slaHours: 72,
      acceptsSubmissions: true,
      redirectAgency: null,
      redirectPhone: null,
      redirectNote: null,
      sortOrder: this.categories.length,
      active: true,
      ...partial,
    };
    this.categories.push(c);
    return c;
  }

  listCategories(): Promise<ComplaintCategoryRecord[]> {
    return Promise.resolve(
      this.categories.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'tr')),
    );
  }

  findCategory(id: string): Promise<ComplaintCategoryRecord | null> {
    return Promise.resolve(this.categories.find((c) => c.id === id) ?? null);
  }

  neighborhoodExists(id: string): Promise<boolean> {
    return Promise.resolve(this.neighborhoods.has(id));
  }

  create(
    data: NewComplaint,
    trackingYear: number,
    event: NewComplaintEvent,
  ): Promise<{ complaint: ComplaintRecord; created: boolean }> {
    const existing = this.complaints.find((c) => c.userId === data.userId && c.idempotencyKey === data.idempotencyKey);
    if (existing) return Promise.resolve({ complaint: strip(existing), created: false });

    const seq = (this.sequences.get(trackingYear) ?? 0) + 1;
    this.sequences.set(trackingYear, seq);
    const now = this.clock.now();
    const category = this.categories.find((c) => c.id === data.categoryId)!;
    const row = {
      id: randomUUID(),
      trackingNo: formatTrackingNo(trackingYear, seq),
      ...data,
      categoryName: category.name,
      unitName: data.unitId ? (this.units.get(data.unitId) ?? null) : null,
      status: 'RECEIVED' as const,
      priority: 'NORMAL' as const,
      assigneeId: null,
      isPublic: false,
      moderationStatus: 'CLEAN' as const,
      moderationReasons: [],
      escalationLevel: 0,
      reopenCount: 0,
      supportCount: 0,
      resolvedAt: null,
      closedAt: null,
      satisfactionScore: null,
      satisfactionNote: null,
      duplicateOfId: null,
      createdAt: now,
      updatedAt: now,
    };
    this.complaints.push(row);
    this.pushEvent(row.id, event);
    return Promise.resolve({ complaint: strip(row), created: true });
  }

  findById(id: string): Promise<ComplaintRecord | null> {
    const c = this.complaints.find((x) => x.id === id);
    return Promise.resolve(c ? strip(c) : null);
  }

  findByTrackingNo(trackingNo: string): Promise<ComplaintRecord | null> {
    const c = this.complaints.find((x) => x.trackingNo === trackingNo);
    return Promise.resolve(c ? strip(c) : null);
  }

  countCreatedByUserSince(userId: string, since: Date): Promise<number> {
    return Promise.resolve(this.complaints.filter((c) => c.userId === userId && c.createdAt >= since).length);
  }

  listByUser(userId: string, page: { skip: number; take: number }): Promise<{ items: ComplaintRecord[]; total: number }> {
    const mine = this.complaints
      .filter((c) => c.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? 1 : -1));
    return Promise.resolve({ items: mine.slice(page.skip, page.skip + page.take).map(strip), total: mine.length });
  }

  listEvents(complaintId: string, opts: { citizenVisibleOnly: boolean }): Promise<ComplaintEventRecord[]> {
    return Promise.resolve(
      this.events.filter((e) => e.complaintId === complaintId && (!opts.citizenVisibleOnly || e.visibleToCitizen)),
    );
  }

  updateIfStatus(
    id: string,
    expectedStatus: ComplaintStatus,
    patch: ComplaintPatch,
    events: NewComplaintEvent[],
  ): Promise<ComplaintRecord | null> {
    const c = this.complaints.find((x) => x.id === id);
    if (!c || c.status !== expectedStatus) return Promise.resolve(null);
    Object.assign(c, patch, { updatedAt: this.clock.now() });
    if (patch.unitId !== undefined) c.unitName = patch.unitId ? (this.units.get(patch.unitId) ?? null) : null;
    for (const e of events) this.pushEvent(id, e);
    return Promise.resolve(strip(c));
  }

  addEvent(complaintId: string, event: NewComplaintEvent): Promise<ComplaintEventRecord> {
    return Promise.resolve(this.pushEvent(complaintId, event));
  }

  private pushEvent(complaintId: string, e: NewComplaintEvent): ComplaintEventRecord {
    const record = { id: randomUUID(), complaintId, createdAt: this.clock.now(), ...e };
    this.events.push(record);
    return record;
  }
}

function strip(row: ComplaintRecord & { idempotencyKey?: string | null }): ComplaintRecord {
  const copy = { ...row };
  delete copy.idempotencyKey;
  return copy;
}

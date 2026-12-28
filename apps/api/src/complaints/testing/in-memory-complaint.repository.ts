import { randomUUID } from 'node:crypto';
import {
  CitizenContact,
  ComplaintPatch,
  ComplaintRepository,
  NearbyComplaint,
  NearbyQuery,
  NewComplaint,
  MapRow,
  ReportRow,
  ReportScope,
  ReplyTemplateRecord,
  ReplyTemplateRepository,
  StaffInboxFilter,
} from '../complaint.repositories';
import { OPEN_STATUSES } from '../complaint-status';
import type {
  ComplaintMediaKind,
  ComplaintMediaRecord,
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
  readonly complaints: (ComplaintRecord & { idempotencyKey: string | null; guestKey?: string | null })[] = [];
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

  readonly usersByPhone = new Map<string, string>();

  findActiveUserIdByPhone(phoneE164: string): Promise<string | null> {
    return Promise.resolve(this.usersByPhone.get(phoneE164) ?? null);
  }

  neighborhoodExists(id: string): Promise<boolean> {
    return Promise.resolve(this.neighborhoods.has(id));
  }

  readonly neighborhoodIds = new Map<string, string>();

  findNeighborhoodByName(name: string): Promise<string | null> {
    return Promise.resolve(this.neighborhoodIds.get(name) ?? null);
  }

  findByGuestKey(key: string): Promise<ComplaintRecord | null> {
    const row = this.complaints.find((c) => c.guestKey === key);
    return Promise.resolve(row ? strip(row) : null);
  }

  create(
    data: NewComplaint,
    trackingYear: number,
    event: NewComplaintEvent,
  ): Promise<{ complaint: ComplaintRecord; created: boolean }> {
    const existing = this.complaints.find((c) =>
      data.enteredById
        ? c.enteredById === data.enteredById && c.idempotencyKey === data.idempotencyKey
        : data.guestKey
          ? c.guestKey === data.guestKey
          : c.userId === data.userId && c.idempotencyKey === data.idempotencyKey,
    );
    if (existing) return Promise.resolve({ complaint: strip(existing), created: false });

    const seq = (this.sequences.get(trackingYear) ?? 0) + 1;
    this.sequences.set(trackingYear, seq);
    const now = this.clock.now();
    const category = this.categories.find((c) => c.id === data.categoryId)!;
    const row = {
      id: randomUUID(),
      trackingNo: formatTrackingNo(trackingYear, seq),
      channel: 'APP' as const,
      enteredById: null,
      contactName: null,
      contactPhone: null,
      ...data,
      categoryName: category.name,
      unitName: data.unitId ? (this.units.get(data.unitId) ?? null) : null,
      status: 'RECEIVED' as const,
      priority: 'NORMAL' as const,
      assigneeId: null,
      isPublic: false,
      escalationLevel: 0,
      reopenCount: 0,
      supportCount: 0,
      resolvedAt: null,
      closedAt: null,
      satisfactionScore: null,
      satisfactionNote: null,
      duplicateOfId: null,
      citizenUpdateAt: null,
      citizenSeenAt: null,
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

  markCitizenUpdate(id: string, at: Date): Promise<void> {
    const c = this.complaints.find((x) => x.id === id);
    if (c) c.citizenUpdateAt = at;
    return Promise.resolve();
  }

  markCitizenSeen(id: string, at: Date): Promise<void> {
    const c = this.complaints.find((x) => x.id === id);
    if (c) c.citizenSeenAt = at;
    return Promise.resolve();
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

  readonly supports = new Set<string>();

  findNearby(q: NearbyQuery): Promise<NearbyComplaint[]> {
    return Promise.resolve(
      this.complaints
        .filter(
          (c) =>
            c.categoryId === q.categoryId &&
            c.lat !== null &&
            c.lng !== null &&
            c.lat >= q.minLat &&
            c.lat <= q.maxLat &&
            c.lng >= q.minLng &&
            c.lng <= q.maxLng &&
            c.createdAt >= q.createdSince &&
            q.statuses.includes(c.status) &&
            c.moderationStatus !== 'HIDDEN' &&
            c.duplicateOfId === null,
        )
        .map((c) => ({
          id: c.id,
          userId: c.userId,
          categoryName: c.categoryName,
          status: c.status,
          lat: c.lat!,
          lng: c.lng!,
          supportCount: c.supportCount,
          createdAt: c.createdAt,
        })),
    );
  }

  addSupport(complaintId: string, userId: string): Promise<number | null> {
    const key = `${complaintId}|${userId}`;
    const c = this.complaints.find((x) => x.id === complaintId);
    if (!c || this.supports.has(key)) return Promise.resolve(null);
    this.supports.add(key);
    c.supportCount += 1;
    return Promise.resolve(c.supportCount);
  }

  readonly contacts = new Map<string, CitizenContact>();
  /** unitId → staff user ids */
  readonly staff = new Map<string, Set<string>>();

  listForStaff(filter: StaffInboxFilter, page: { skip: number; take: number }): Promise<{ items: ComplaintRecord[]; total: number }> {
    const moderation = { VISIBLE: ['CLEAN', 'APPROVED'], FLAGGED: ['FLAGGED'], HIDDEN: ['HIDDEN'] }[filter.moderation];
    const q = filter.q?.toLocaleLowerCase('tr');
    const rows = this.complaints
      .filter((c) => {
        const unitOk =
          c.unitId === null ? filter.includeUnassigned : filter.unitIds === null || filter.unitIds.includes(c.unitId);
        return (
          unitOk &&
          moderation.includes(c.moderationStatus) &&
          (!filter.status || c.status === filter.status) &&
          (!filter.categoryId || c.categoryId === filter.categoryId) &&
          (!filter.neighborhoodId || c.neighborhoodId === filter.neighborhoodId) &&
          (!filter.priority || c.priority === filter.priority) &&
          (!filter.slaBreachedAt || (OPEN_STATUSES.includes(c.status) && c.slaDueAt < filter.slaBreachedAt)) &&
          (!q || c.trackingNo.toLocaleLowerCase('tr') === q || c.title.toLocaleLowerCase('tr').includes(q))
        );
      })
      .sort((a, b) => {
        const open = OPEN_STATUSES.includes(a.status);
        if (open !== OPEN_STATUSES.includes(b.status)) return open ? -1 : 1;
        return (open ? a.slaDueAt.getTime() - b.slaDueAt.getTime() : b.createdAt.getTime() - a.createdAt.getTime()) || (a.id < b.id ? -1 : 1);
      });
    return Promise.resolve({ items: rows.slice(page.skip, page.skip + page.take).map(strip), total: rows.length });
  }

  citizenContact(userId: string): Promise<CitizenContact | null> {
    return Promise.resolve(this.contacts.get(userId) ?? null);
  }

  /** Test hook: panel accounts by id. */
  readonly staffDirectory = new Map<string, string | null>();

  staffNames(userIds: string[]): Promise<Map<string, string | null>> {
    return Promise.resolve(new Map(userIds.filter((id) => this.staffDirectory.has(id)).map((id) => [id, this.staffDirectory.get(id) ?? null])));
  }

  unitExists(unitId: string): Promise<boolean> {
    return Promise.resolve(this.units.has(unitId));
  }

  isStaffOfUnit(userId: string, unitId: string): Promise<boolean> {
    return Promise.resolve(this.staff.get(unitId)?.has(userId) ?? false);
  }

  findOverdue(escalationLevel: number, dueBefore: Date, take: number): Promise<ComplaintRecord[]> {
    return Promise.resolve(
      this.complaints
        .filter(
          (c) =>
            OPEN_STATUSES.includes(c.status) &&
            c.moderationStatus !== 'HIDDEN' &&
            c.escalationLevel === escalationLevel &&
            c.slaDueAt < dueBefore,
        )
        .sort((a, b) => a.slaDueAt.getTime() - b.slaDueAt.getTime())
        .slice(0, take)
        .map(strip),
    );
  }

  escalate(id: string, fromLevel: number, toLevel: number, event: NewComplaintEvent): Promise<ComplaintRecord | null> {
    const c = this.complaints.find((x) => x.id === id);
    if (!c || c.escalationLevel !== fromLevel || !OPEN_STATUSES.includes(c.status)) return Promise.resolve(null);
    c.escalationLevel = toLevel;
    c.updatedAt = this.clock.now();
    this.pushEvent(id, event);
    return Promise.resolve(strip(c));
  }

  findResolvedBefore(before: Date, take: number): Promise<ComplaintRecord[]> {
    return Promise.resolve(
      this.complaints
        .filter((c) => c.status === 'RESOLVED' && c.resolvedAt !== null && c.resolvedAt < before)
        .sort((a, b) => a.resolvedAt!.getTime() - b.resolvedAt!.getTime())
        .slice(0, take)
        .map(strip),
    );
  }

  readonly media: ComplaintMediaRecord[] = [];
  readonly neighborhoodNames = new Map<string, string>();

  reportRows(scope: ReportScope, take: number): Promise<ReportRow[]> {
    return Promise.resolve(
      this.complaints
        .filter(
          (c) =>
            c.moderationStatus !== 'HIDDEN' &&
            c.createdAt >= scope.createdFrom &&
            c.createdAt < scope.createdTo &&
            (c.unitId === null ? scope.includeUnassigned : scope.unitIds === null || scope.unitIds.includes(c.unitId)),
        )
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .slice(0, take)
        .map((c) => ({
          trackingNo: c.trackingNo,
          status: c.status,
          priority: c.priority,
          categoryId: c.categoryId,
          unitId: c.unitId,
          neighborhoodId: c.neighborhoodId,
          createdAt: c.createdAt,
          resolvedAt: c.resolvedAt,
          slaDueAt: c.slaDueAt,
          satisfactionScore: c.satisfactionScore,
          supportCount: c.supportCount,
        })),
    );
  }

  mapRows(scope: ReportScope, take: number): Promise<MapRow[]> {
    return Promise.resolve(
      this.complaints
        .filter(
          (c) =>
            (c.moderationStatus === 'CLEAN' || c.moderationStatus === 'APPROVED') &&
            c.duplicateOfId === null &&
            c.createdAt >= scope.createdFrom &&
            c.createdAt < scope.createdTo &&
            (c.unitId === null ? scope.includeUnassigned : scope.unitIds === null || scope.unitIds.includes(c.unitId)),
        )
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, take)
        .map((c) => ({
          id: c.id,
          trackingNo: c.trackingNo,
          title: c.title,
          status: c.status,
          priority: c.priority,
          categoryId: c.categoryId,
          unitId: c.unitId,
          neighborhoodId: c.neighborhoodId,
          lat: c.lat,
          lng: c.lng,
          supportCount: c.supportCount,
          slaDueAt: c.slaDueAt,
          createdAt: c.createdAt,
        })),
    );
  }

  lookupNames(ids: { categoryIds: string[]; unitIds: string[]; neighborhoodIds: string[] }) {
    const pick = (source: Map<string, string>, wanted: string[]) =>
      new Map(wanted.filter((id) => source.has(id)).map((id) => [id, source.get(id)!]));
    return Promise.resolve({
      categories: pick(new Map(this.categories.map((c) => [c.id, c.name])), ids.categoryIds),
      units: pick(this.units, ids.unitIds),
      neighborhoods: pick(this.neighborhoodNames, ids.neighborhoodIds),
    });
  }

  addMedia(
    data: Omit<ComplaintMediaRecord, 'id' | 'scanStatus' | 'createdAt' | 'thumbKey'>,
    event: NewComplaintEvent | null,
  ): Promise<ComplaintMediaRecord> {
    const row: ComplaintMediaRecord = { id: randomUUID(), scanStatus: 'PENDING', createdAt: this.clock.now(), thumbKey: null, ...data };
    this.media.push(row);
    if (event) this.pushEvent(data.complaintId, event);
    return Promise.resolve({ ...row });
  }

  listMedia(complaintId: string): Promise<ComplaintMediaRecord[]> {
    return Promise.resolve(this.media.filter((m) => m.complaintId === complaintId).map((m) => ({ ...m })));
  }

  countMedia(complaintId: string, kind: ComplaintMediaKind): Promise<number> {
    return Promise.resolve(this.media.filter((m) => m.complaintId === complaintId && m.kind === kind).length);
  }

  supportedBy(userId: string, complaintIds: string[]): Promise<Set<string>> {
    return Promise.resolve(new Set(complaintIds.filter((id) => this.supports.has(`${id}|${userId}`))));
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

export class InMemoryReplyTemplateRepository extends ReplyTemplateRepository {
  readonly rows: ReplyTemplateRecord[] = [];

  constructor(private readonly clock: Clock) {
    super();
  }

  list(unitIds: readonly string[] | null, categoryId?: string): Promise<ReplyTemplateRecord[]> {
    return Promise.resolve(
      this.rows
        .filter(
          (t) =>
            t.active &&
            (t.unitId === null || unitIds === null || unitIds.includes(t.unitId)) &&
            (!categoryId || t.categoryId === null || t.categoryId === categoryId),
        )
        .sort((a, b) => a.title.localeCompare(b.title, 'tr')),
    );
  }

  findById(id: string): Promise<ReplyTemplateRecord | null> {
    return Promise.resolve(this.rows.find((t) => t.id === id) ?? null);
  }

  create(data: Omit<ReplyTemplateRecord, 'id' | 'active' | 'updatedAt'>): Promise<ReplyTemplateRecord> {
    const row = { id: randomUUID(), active: true, updatedAt: this.clock.now(), ...data };
    this.rows.push(row);
    return Promise.resolve({ ...row });
  }

  update(id: string, patch: Partial<Pick<ReplyTemplateRecord, 'title' | 'body' | 'categoryId' | 'active'>>): Promise<ReplyTemplateRecord> {
    const row = this.rows.find((t) => t.id === id)!;
    Object.assign(row, patch, { updatedAt: this.clock.now() });
    return Promise.resolve({ ...row });
  }
}

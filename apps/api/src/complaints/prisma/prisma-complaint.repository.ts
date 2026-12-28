import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { STAFF_ROLES } from '../../authz/principal';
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
  ComplaintEventPayload,
  ComplaintEventRecord,
  ComplaintRecord,
  ComplaintStatus,
  NewComplaintEvent,
} from '../complaint.types';
import { formatTrackingNo } from '../tracking-no';

const complaintInclude = {
  category: { select: { name: true } },
  unit: { select: { name: true } },
} satisfies Prisma.ComplaintInclude;

type ComplaintRow = Prisma.ComplaintGetPayload<{ include: typeof complaintInclude }>;

function toRecord(row: ComplaintRow): ComplaintRecord {
  return {
    id: row.id,
    trackingNo: row.trackingNo,
    userId: row.userId,
    kind: row.kind,
    channel: row.channel,
    enteredById: row.enteredById,
    contactName: row.contactName,
    contactPhone: row.contactPhone,
    categoryId: row.categoryId,
    categoryName: row.category.name,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    unitId: row.unitId,
    unitName: row.unit?.name ?? null,
    assigneeId: row.assigneeId,
    neighborhoodId: row.neighborhoodId,
    lat: row.lat,
    lng: row.lng,
    addressText: row.addressText,
    isPublic: row.isPublic,
    citizenUpdateAt: row.citizenUpdateAt,
    citizenSeenAt: row.citizenSeenAt,
    moderationStatus: row.moderationStatus,
    moderationReasons: row.moderationReasons,
    slaDueAt: row.slaDueAt,
    escalationLevel: row.escalationLevel,
    reopenCount: row.reopenCount,
    supportCount: row.supportCount,
    resolvedAt: row.resolvedAt,
    closedAt: row.closedAt,
    satisfactionScore: row.satisfactionScore,
    satisfactionNote: row.satisfactionNote,
    duplicateOfId: row.duplicateOfId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toEvent(row: {
  id: string;
  complaintId: string;
  actorId: string | null;
  type: ComplaintEventRecord['type'];
  payload: Prisma.JsonValue;
  visibleToCitizen: boolean;
  createdAt: Date;
}): ComplaintEventRecord {
  const payload: ComplaintEventPayload =
    row.payload && typeof row.payload === 'object' && !Array.isArray(row.payload) ? row.payload : {};
  return { ...row, payload };
}

function eventData(e: NewComplaintEvent) {
  return {
    actorId: e.actorId,
    type: e.type,
    payload: e.payload as Prisma.InputJsonObject,
    visibleToCitizen: e.visibleToCitizen,
  };
}

function isUniqueViolation(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
}

/** Processing bookkeeping (K-081) is not part of the complaint view. */
const MEDIA_OMIT = { updatedAt: true, scanAttempts: true, scannedAt: true } as const;

@Injectable()
export class PrismaComplaintRepository extends ComplaintRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  listCategories(): Promise<ComplaintCategoryRecord[]> {
    return this.prisma.complaintCategory.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      omit: { createdAt: true, updatedAt: true, source: true, sourceCheckedAt: true },
    });
  }

  findCategory(id: string): Promise<ComplaintCategoryRecord | null> {
    return this.prisma.complaintCategory.findUnique({
      where: { id },
      omit: { createdAt: true, updatedAt: true, source: true, sourceCheckedAt: true },
    });
  }

  async neighborhoodExists(id: string): Promise<boolean> {
    return (await this.prisma.neighborhood.count({ where: { id } })) > 0;
  }

  async findNeighborhoodByName(name: string): Promise<string | null> {
    return (await this.prisma.neighborhood.findUnique({ where: { name }, select: { id: true } }))?.id ?? null;
  }

  async findByGuestKey(key: string): Promise<ComplaintRecord | null> {
    const row = await this.prisma.complaint.findFirst({ where: { guestKey: key, deletedAt: null }, include: complaintInclude });
    return row ? toRecord(row) : null;
  }

  async create(
    data: NewComplaint,
    trackingYear: number,
    event: NewComplaintEvent,
  ): Promise<{ complaint: ComplaintRecord; created: boolean }> {
    const existing = await this.findByIdempotencyKey(data);
    if (existing) return { complaint: existing, created: false };
    try {
      const row = await this.prisma.$transaction(async (tx) => {
        // Atomic per-year counter: concurrent submissions never get the same number.
        const [{ last_value }] = await tx.$queryRaw<{ last_value: number }[]>`
          INSERT INTO complaint_sequences (year, last_value, updated_at) VALUES (${trackingYear}, 1, now())
          ON CONFLICT (year) DO UPDATE SET last_value = complaint_sequences.last_value + 1, updated_at = now()
          RETURNING last_value`;
        return tx.complaint.create({
          data: {
            ...data,
            trackingNo: formatTrackingNo(trackingYear, Number(last_value)),
            events: { create: eventData(event) },
          },
          include: complaintInclude,
        });
      });
      return { complaint: toRecord(row), created: true };
    } catch (err) {
      // Lost a race with a retry of the same submission: return the winner.
      if (isUniqueViolation(err)) {
        const winner = await this.findByIdempotencyKey(data);
        if (winner) return { complaint: winner, created: false };
      }
      throw err;
    }
  }

  private async findByIdempotencyKey(data: NewComplaint): Promise<ComplaintRecord | null> {
    const where: Prisma.ComplaintWhereInput = data.enteredById
      ? { enteredById: data.enteredById, idempotencyKey: data.idempotencyKey }
      : data.userId
        ? { userId: data.userId, idempotencyKey: data.idempotencyKey }
        : data.guestKey
          ? { guestKey: data.guestKey }
          : { id: { in: [] } };
    const row = await this.prisma.complaint.findFirst({ where, include: complaintInclude });
    return row ? toRecord(row) : null;
  }

  async findActiveUserIdByPhone(phoneE164: string): Promise<string | null> {
    const user = await this.prisma.user.findFirst({
      where: { phoneE164, status: 'ACTIVE', deletedAt: null },
      select: { id: true },
    });
    return user?.id ?? null;
  }

  async findById(id: string): Promise<ComplaintRecord | null> {
    const row = await this.prisma.complaint.findFirst({ where: { id, deletedAt: null }, include: complaintInclude });
    return row ? toRecord(row) : null;
  }

  async findByTrackingNo(trackingNo: string): Promise<ComplaintRecord | null> {
    const row = await this.prisma.complaint.findFirst({ where: { trackingNo, deletedAt: null }, include: complaintInclude });
    return row ? toRecord(row) : null;
  }

  countCreatedByUserSince(userId: string, since: Date): Promise<number> {
    return this.prisma.complaint.count({ where: { userId, createdAt: { gte: since } } });
  }

  async markCitizenUpdate(id: string, at: Date): Promise<void> {
    // Raw columns only: bumping updated_at here would reorder panel lists for a notification.
    await this.prisma.$executeRaw`UPDATE complaints SET citizen_update_at = ${at} WHERE id = ${id}::uuid`;
  }

  async markCitizenSeen(id: string, at: Date): Promise<void> {
    await this.prisma.$executeRaw`UPDATE complaints SET citizen_seen_at = ${at} WHERE id = ${id}::uuid`;
  }

  async listByUser(userId: string, page: { skip: number; take: number }): Promise<{ items: ComplaintRecord[]; total: number }> {
    const where = { userId, deletedAt: null };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.complaint.findMany({
        where,
        include: complaintInclude,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: page.skip,
        take: page.take,
      }),
      this.prisma.complaint.count({ where }),
    ]);
    return { items: rows.map(toRecord), total };
  }

  async listEvents(complaintId: string, opts: { citizenVisibleOnly: boolean }): Promise<ComplaintEventRecord[]> {
    const rows = await this.prisma.complaintEvent.findMany({
      where: { complaintId, ...(opts.citizenVisibleOnly ? { visibleToCitizen: true } : {}) },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map(toEvent);
  }

  async updateIfStatus(
    id: string,
    expectedStatus: ComplaintStatus,
    patch: ComplaintPatch,
    events: NewComplaintEvent[],
  ): Promise<ComplaintRecord | null> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.complaint.updateMany({ where: { id, status: expectedStatus, deletedAt: null }, data: patch });
      if (count === 0) return null;
      if (events.length > 0) {
        await tx.complaintEvent.createMany({ data: events.map((e) => ({ complaintId: id, ...eventData(e) })) });
      }
      const row = await tx.complaint.findUniqueOrThrow({ where: { id }, include: complaintInclude });
      return toRecord(row);
    });
  }

  async addEvent(complaintId: string, event: NewComplaintEvent): Promise<ComplaintEventRecord> {
    const row = await this.prisma.complaintEvent.create({ data: { complaintId, ...eventData(event) } });
    return toEvent(row);
  }

  async findNearby(q: NearbyQuery): Promise<NearbyComplaint[]> {
    const rows = await this.prisma.complaint.findMany({
      where: {
        categoryId: q.categoryId,
        deletedAt: null,
        duplicateOfId: null,
        moderationStatus: { not: 'HIDDEN' },
        status: { in: [...q.statuses] },
        createdAt: { gte: q.createdSince },
        lat: { gte: q.minLat, lte: q.maxLat },
        lng: { gte: q.minLng, lte: q.maxLng },
      },
      select: {
        id: true,
        userId: true,
        status: true,
        lat: true,
        lng: true,
        supportCount: true,
        createdAt: true,
        category: { select: { name: true } },
      },
      take: 50,
    });
    return rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      categoryName: r.category.name,
      status: r.status,
      lat: r.lat!,
      lng: r.lng!,
      supportCount: r.supportCount,
      createdAt: r.createdAt,
    }));
  }

  async addSupport(complaintId: string, userId: string): Promise<number | null> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.complaintSupport.create({ data: { complaintId, userId } });
        const row = await tx.complaint.update({
          where: { id: complaintId },
          data: { supportCount: { increment: 1 } },
          select: { supportCount: true },
        });
        return row.supportCount;
      });
    } catch (err) {
      if (isUniqueViolation(err)) return null;
      throw err;
    }
  }

  async supportedBy(userId: string, complaintIds: string[]): Promise<Set<string>> {
    if (complaintIds.length === 0) return new Set();
    const rows = await this.prisma.complaintSupport.findMany({
      where: { userId, complaintId: { in: complaintIds } },
      select: { complaintId: true },
    });
    return new Set(rows.map((r) => r.complaintId));
  }

  async listForStaff(
    filter: StaffInboxFilter,
    page: { skip: number; take: number },
  ): Promise<{ items: ComplaintRecord[]; total: number }> {
    const moderation = { VISIBLE: ['CLEAN', 'APPROVED'], FLAGGED: ['FLAGGED'], HIDDEN: ['HIDDEN'] } as const;
    const unitScope: Prisma.ComplaintWhereInput[] = [];
    if (filter.unitIds === null) unitScope.push({ unitId: { not: null } });
    else if (filter.unitIds.length > 0) unitScope.push({ unitId: { in: [...filter.unitIds] } });
    if (filter.includeUnassigned) unitScope.push({ unitId: null });

    const q = filter.q?.trim();
    const and: Prisma.ComplaintWhereInput[] = [
      // No scope at all → match nothing.
      { OR: unitScope.length > 0 ? unitScope : [{ id: { in: [] } }] },
    ];
    if (filter.slaBreachedAt) and.push({ slaDueAt: { lt: filter.slaBreachedAt }, status: { in: [...OPEN_STATUSES] } });
    if (q) and.push({ OR: [{ trackingNo: q.toUpperCase() }, { title: { contains: q, mode: 'insensitive' } }] });
    const where: Prisma.ComplaintWhereInput = {
      deletedAt: null,
      moderationStatus: { in: [...moderation[filter.moderation]] },
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.categoryId ? { categoryId: filter.categoryId } : {}),
      ...(filter.neighborhoodId ? { neighborhoodId: filter.neighborhoodId } : {}),
      ...(filter.priority ? { priority: filter.priority } : {}),
      AND: and,
    };
    // Open work first. By the due date alone, the first pages fill up with work that was finished long ago (K-267).
    const open: Prisma.ComplaintWhereInput = { AND: [where, { status: { in: [...OPEN_STATUSES] } }] };
    const finished: Prisma.ComplaintWhereInput = { AND: [where, { status: { notIn: [...OPEN_STATUSES] } }] };
    return this.prisma.$transaction(async (tx) => {
      const openCount = await tx.complaint.count({ where: open });
      const total = openCount + (await tx.complaint.count({ where: finished }));
      const rows =
        page.skip < openCount
          ? await tx.complaint.findMany({ where: open, include: complaintInclude, orderBy: [{ slaDueAt: 'asc' }, { id: 'asc' }], skip: page.skip, take: page.take })
          : [];
      const left = page.take - rows.length;
      const more =
        left > 0 && total > openCount
          ? await tx.complaint.findMany({ where: finished, include: complaintInclude, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: Math.max(0, page.skip - openCount), take: left })
          : [];
      return { items: [...rows, ...more].map(toRecord), total };
    });
  }

  async citizenContact(userId: string): Promise<CitizenContact | null> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { fullName: true, phoneE164: true },
    });
    // The phone column is nullable since account deletion frees the number (K-028); no phone, no contact.
    return user?.phoneE164 ? { fullName: user.fullName, phoneE164: user.phoneE164 } : null;
  }

  async staffNames(userIds: string[]): Promise<Map<string, string | null>> {
    if (!userIds.length) return new Map();
    const rows = await this.prisma.user.findMany({
      where: { id: { in: userIds }, role: { in: [...STAFF_ROLES] } },
      select: { id: true, fullName: true },
    });
    return new Map(rows.map((r) => [r.id, r.fullName]));
  }

  async unitExists(unitId: string): Promise<boolean> {
    return (await this.prisma.unit.count({ where: { id: unitId, active: true } })) > 0;
  }

  async isStaffOfUnit(userId: string, unitId: string): Promise<boolean> {
    return (await this.prisma.staffMember.count({ where: { userId, unitId, user: { status: 'ACTIVE' } } })) > 0;
  }

  async findOverdue(escalationLevel: number, dueBefore: Date, take: number): Promise<ComplaintRecord[]> {
    const rows = await this.prisma.complaint.findMany({
      where: {
        deletedAt: null,
        status: { in: [...OPEN_STATUSES] },
        moderationStatus: { not: 'HIDDEN' },
        escalationLevel,
        slaDueAt: { lt: dueBefore },
      },
      include: complaintInclude,
      orderBy: [{ slaDueAt: 'asc' }, { id: 'asc' }],
      take,
    });
    return rows.map(toRecord);
  }

  async escalate(id: string, fromLevel: number, toLevel: number, event: NewComplaintEvent): Promise<ComplaintRecord | null> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.complaint.updateMany({
        where: { id, escalationLevel: fromLevel, status: { in: [...OPEN_STATUSES] }, deletedAt: null },
        data: { escalationLevel: toLevel },
      });
      if (count === 0) return null;
      await tx.complaintEvent.create({ data: { complaintId: id, ...eventData(event) } });
      return toRecord(await tx.complaint.findUniqueOrThrow({ where: { id }, include: complaintInclude }));
    });
  }

  async findResolvedBefore(before: Date, take: number): Promise<ComplaintRecord[]> {
    const rows = await this.prisma.complaint.findMany({
      where: { deletedAt: null, status: 'RESOLVED', resolvedAt: { lt: before } },
      include: complaintInclude,
      orderBy: [{ resolvedAt: 'asc' }, { id: 'asc' }],
      take,
    });
    return rows.map(toRecord);
  }

  async addMedia(
    data: Omit<ComplaintMediaRecord, 'id' | 'scanStatus' | 'createdAt' | 'thumbKey'>,
    event: NewComplaintEvent | null,
  ): Promise<ComplaintMediaRecord> {
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.complaintMedia.create({ data, omit: MEDIA_OMIT });
      if (event) await tx.complaintEvent.create({ data: { complaintId: data.complaintId, ...eventData(event) } });
      return row;
    });
  }

  listMedia(complaintId: string): Promise<ComplaintMediaRecord[]> {
    return this.prisma.complaintMedia.findMany({
      where: { complaintId },
      omit: MEDIA_OMIT,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }

  countMedia(complaintId: string, kind: ComplaintMediaKind): Promise<number> {
    return this.prisma.complaintMedia.count({ where: { complaintId, kind } });
  }

  reportRows(scope: ReportScope, take: number): Promise<ReportRow[]> {
    return this.prisma.complaint.findMany({
      where: { ...scopeWhere(scope), moderationStatus: { not: 'HIDDEN' } },
      select: {
        trackingNo: true,
        status: true,
        priority: true,
        categoryId: true,
        unitId: true,
        neighborhoodId: true,
        createdAt: true,
        resolvedAt: true,
        slaDueAt: true,
        satisfactionScore: true,
        supportCount: true,
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take,
    });
  }

  mapRows(scope: ReportScope, take: number): Promise<MapRow[]> {
    return this.prisma.complaint.findMany({
      where: { ...scopeWhere(scope), moderationStatus: { in: ['CLEAN', 'APPROVED'] }, duplicateOfId: null },
      select: {
        id: true,
        trackingNo: true,
        title: true,
        status: true,
        priority: true,
        categoryId: true,
        unitId: true,
        neighborhoodId: true,
        lat: true,
        lng: true,
        supportCount: true,
        slaDueAt: true,
        createdAt: true,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take,
    });
  }

  async lookupNames(ids: { categoryIds: string[]; unitIds: string[]; neighborhoodIds: string[] }) {
    const [categories, units, neighborhoods] = await Promise.all([
      this.prisma.complaintCategory.findMany({ where: { id: { in: ids.categoryIds } }, select: { id: true, name: true } }),
      this.prisma.unit.findMany({ where: { id: { in: ids.unitIds } }, select: { id: true, name: true } }),
      this.prisma.neighborhood.findMany({ where: { id: { in: ids.neighborhoodIds } }, select: { id: true, name: true } }),
    ]);
    const toMap = (rows: { id: string; name: string }[]) => new Map(rows.map((r) => [r.id, r.name]));
    return { categories: toMap(categories), units: toMap(units), neighborhoods: toMap(neighborhoods) };
  }
}

const templateSelect = {
  id: true,
  title: true,
  body: true,
  unitId: true,
  categoryId: true,
  active: true,
  updatedAt: true,
} as const;

@Injectable()
export class PrismaReplyTemplateRepository extends ReplyTemplateRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  list(unitIds: readonly string[] | null, categoryId?: string): Promise<ReplyTemplateRecord[]> {
    return this.prisma.complaintReplyTemplate.findMany({
      where: {
        active: true,
        ...(unitIds === null ? {} : { OR: [{ unitId: null }, { unitId: { in: [...unitIds] } }] }),
        ...(categoryId ? { AND: [{ OR: [{ categoryId: null }, { categoryId }] }] } : {}),
      },
      select: templateSelect,
      orderBy: [{ title: 'asc' }, { id: 'asc' }],
    });
  }

  findById(id: string): Promise<ReplyTemplateRecord | null> {
    return this.prisma.complaintReplyTemplate.findUnique({ where: { id }, select: templateSelect });
  }

  create(data: Omit<ReplyTemplateRecord, 'id' | 'active' | 'updatedAt'>): Promise<ReplyTemplateRecord> {
    return this.prisma.complaintReplyTemplate.create({ data, select: templateSelect });
  }

  update(
    id: string,
    patch: Partial<Pick<ReplyTemplateRecord, 'title' | 'body' | 'categoryId' | 'active'>>,
  ): Promise<ReplyTemplateRecord> {
    return this.prisma.complaintReplyTemplate.update({ where: { id }, data: patch, select: templateSelect });
  }
}

/** Complaints of the scope's units (and those without one, if included) created in its window. */
function scopeWhere(scope: ReportScope): Prisma.ComplaintWhereInput {
  const units: Prisma.ComplaintWhereInput[] = [];
  if (scope.unitIds === null) units.push({ unitId: { not: null } });
  else if (scope.unitIds.length > 0) units.push({ unitId: { in: [...scope.unitIds] } });
  if (scope.includeUnassigned) units.push({ unitId: null });
  return {
    deletedAt: null,
    createdAt: { gte: scope.createdFrom, lt: scope.createdTo },
    OR: units.length > 0 ? units : [{ id: { in: [] } }],
  };
}

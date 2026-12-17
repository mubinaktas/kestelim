import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { istanbulDate } from '../common/istanbul-time';
import { auditInTx, StaffActor } from '../common/tx-audit';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { businessErrors, CHECKED_FIELDS, normalizeBusinessPhone } from './directory-rules';

type BusinessRow = Prisma.BusinessGetPayload<{ include: { category: { select: { name: true } } } }>;

export interface BusinessInput {
  categoryId: string;
  name: string;
  description?: string | null;
  address: string;
  neighborhoodId?: string | null;
  lat?: number | null;
  lng?: number | null;
  phone?: string | null;
  website?: string | null;
  hoursText?: string | null;
  sourceNote: string;
  sourceCheckedOn: string;
  active?: boolean;
}
export type BusinessPatch = Partial<BusinessInput>;

export interface BusinessView {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  description: string | null;
  address: string;
  neighborhoodId: string | null;
  neighborhoodName: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  website: string | null;
  hoursText: string | null;
  checkedOn: string;
}
export interface AdminBusinessView extends BusinessView {
  sourceNote: string;
  active: boolean;
  updatedAt: Date;
}
export interface CategoryView {
  id: string;
  name: string;
  icon: string | null;
  businessCount: number;
}
export interface AdminCategoryView extends CategoryView {
  sortOrder: number;
  active: boolean;
}
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

const INCLUDE = { category: { select: { name: true } } } as const;
const dateOnly = (d: Date): string => d.toISOString().slice(0, 10);
const invalid = (...fields: string[]): ApiError => new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields });

/** Local business directory, "Esnaf rehberi" (CLAUDE.md §6.7; docs/KARARLAR.md K-120). */
@Injectable()
export class DirectoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  // ── Public ────────────────────────────────────────────────────────────────────────────────

  async categories(): Promise<CategoryView[]> {
    const rows = await this.prisma.businessCategory.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { businesses: { where: { active: true, deletedAt: null } } } } },
    });
    return rows.map((c) => ({ id: c.id, name: c.name, icon: c.icon, businessCount: c._count.businesses }));
  }

  async list(q: { categoryId?: string; neighborhoodId?: string; q?: string; page?: number; limit?: number }): Promise<Page<BusinessView>> {
    const page = q.page ?? 1;
    const limit = q.limit ?? 30;
    const where: Prisma.BusinessWhereInput = {
      active: true,
      deletedAt: null,
      category: { active: true },
      ...(q.categoryId ? { categoryId: q.categoryId } : {}),
      ...(q.neighborhoodId ? { neighborhoodId: q.neighborhoodId } : {}),
      ...(q.q ? { name: { contains: q.q.trim(), mode: 'insensitive' } } : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.business.count({ where }),
      this.prisma.business.findMany({ where, orderBy: [{ name: 'asc' }, { id: 'asc' }], skip: (page - 1) * limit, take: limit, include: INCLUDE }),
    ]);
    return { items: await this.views(rows), total, page, limit };
  }

  async detail(id: string): Promise<BusinessView> {
    const row = await this.prisma.business.findFirst({ where: { id, active: true, deletedAt: null, category: { active: true } }, include: INCLUDE });
    if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return (await this.views([row]))[0];
  }

  // ── Panel: categories ─────────────────────────────────────────────────────────────────────

  async adminCategories(): Promise<AdminCategoryView[]> {
    const rows = await this.prisma.businessCategory.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { businesses: { where: { active: true, deletedAt: null } } } } },
    });
    return rows.map((c) => ({ id: c.id, name: c.name, icon: c.icon, sortOrder: c.sortOrder, active: c.active, businessCount: c._count.businesses }));
  }

  async createCategory(input: { name: string; icon?: string | null; sortOrder?: number; active?: boolean }, actor: StaffActor): Promise<AdminCategoryView> {
    const data = { name: input.name.trim(), icon: input.icon ?? null, sortOrder: input.sortOrder ?? 0, active: input.active ?? true };
    const row = await this.writeCategory(() =>
      this.prisma.$transaction(async (tx) => {
        const c = await tx.businessCategory.create({ data });
        await auditInTx(tx, actor, { action: 'DIRECTORY_CATEGORY_CREATED', entity: 'business_category', entityId: c.id, diff: { after: data } });
        return c;
      }),
    );
    return this.adminCategory(row.id);
  }

  async updateCategory(id: string, patch: { name?: string; icon?: string | null; sortOrder?: number; active?: boolean }, actor: StaffActor): Promise<AdminCategoryView> {
    const before = await this.prisma.businessCategory.findUnique({ where: { id } });
    if (!before) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    const data = { ...patch, ...(patch.name !== undefined ? { name: patch.name.trim() } : {}) };
    await this.writeCategory(() =>
      this.prisma.$transaction(async (tx) => {
        const c = await tx.businessCategory.update({ where: { id }, data });
        await auditInTx(tx, actor, { action: 'DIRECTORY_CATEGORY_UPDATED', entity: 'business_category', entityId: id, diff: { patch: data } });
        return c;
      }),
    );
    return this.adminCategory(id);
  }

  async deleteCategory(id: string, actor: StaffActor): Promise<void> {
    const c = await this.prisma.businessCategory.findUnique({ where: { id }, include: { _count: { select: { businesses: { where: { deletedAt: null } } } } } });
    if (!c) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    if (c._count.businesses > 0) throw new ApiError('DIRECTORY_CATEGORY_NOT_EMPTY', HttpStatus.CONFLICT);
    await this.prisma.$transaction(async (tx) => {
      await tx.business.deleteMany({ where: { categoryId: id } }); // only soft-deleted rows can be left
      await tx.businessCategory.delete({ where: { id } });
      await auditInTx(tx, actor, { action: 'DIRECTORY_CATEGORY_DELETED', entity: 'business_category', entityId: id, diff: { name: c.name } });
    });
  }

  // ── Panel: businesses ─────────────────────────────────────────────────────────────────────

  async adminList(q: { categoryId?: string; neighborhoodId?: string; q?: string; inactiveOnly?: boolean; page?: number; limit?: number }): Promise<Page<AdminBusinessView>> {
    const page = q.page ?? 1;
    const limit = q.limit ?? 30;
    const where: Prisma.BusinessWhereInput = {
      deletedAt: null,
      ...(q.inactiveOnly ? { active: false } : {}),
      ...(q.categoryId ? { categoryId: q.categoryId } : {}),
      ...(q.neighborhoodId ? { neighborhoodId: q.neighborhoodId } : {}),
      ...(q.q ? { name: { contains: q.q.trim(), mode: 'insensitive' } } : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.business.count({ where }),
      this.prisma.business.findMany({ where, orderBy: [{ name: 'asc' }, { id: 'asc' }], skip: (page - 1) * limit, take: limit, include: INCLUDE }),
    ]);
    return { items: await this.adminViews(rows), total, page, limit };
  }

  async adminOne(id: string): Promise<AdminBusinessView> {
    const row = await this.prisma.business.findFirst({ where: { id, deletedAt: null }, include: INCLUDE });
    if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return (await this.adminViews([row]))[0];
  }

  async create(input: BusinessInput, actor: StaffActor): Promise<AdminBusinessView> {
    const data = await this.checked(input);
    const row = await this.prisma.$transaction(async (tx) => {
      const b = await tx.business.create({ data: { ...data, createdById: actor.actorId } });
      await auditInTx(tx, actor, { action: 'BUSINESS_CREATED', entity: 'business', entityId: b.id, diff: { after: data } });
      return b;
    });
    return this.adminOne(row.id);
  }

  async update(id: string, patch: BusinessPatch, actor: StaffActor): Promise<AdminBusinessView> {
    const before = await this.prisma.business.findFirst({ where: { id, deletedAt: null } });
    if (!before) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    const prev = dateOnly(before.sourceCheckedOn);
    const defined = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)) as BusinessPatch;
    const same = (f: (typeof CHECKED_FIELDS)[number]): boolean => {
      const next = (defined as Record<string, unknown>)[f];
      if (f === 'phone') return (typeof next === 'string' ? normalizeBusinessPhone(next) : next) === before.phone;
      return (typeof next === 'string' ? next.trim() : next) === (before as Record<string, unknown>)[f];
    };
    const changesFact = CHECKED_FIELDS.some((f) => f in defined && !same(f));
    // A changed fact must be checked again: a check date is required and cannot be older than the last one.
    if (changesFact && (patch.sourceCheckedOn === undefined || patch.sourceCheckedOn < prev)) throw invalid('sourceCheckedOn');
    const merged: BusinessInput = {
      categoryId: before.categoryId,
      name: before.name,
      description: before.description,
      address: before.address,
      neighborhoodId: before.neighborhoodId,
      lat: before.lat,
      lng: before.lng,
      phone: before.phone,
      website: before.website,
      hoursText: before.hoursText,
      sourceNote: before.sourceNote,
      sourceCheckedOn: prev,
      active: before.active,
      ...defined,
    };
    const data = await this.checked(merged);
    await this.prisma.$transaction(async (tx) => {
      await tx.business.update({ where: { id }, data });
      await auditInTx(tx, actor, { action: 'BUSINESS_UPDATED', entity: 'business', entityId: id, diff: { patch: defined } });
    });
    return this.adminOne(id);
  }

  /** Soft delete: the row is hidden everywhere; the audit row keeps who removed it. */
  async remove(id: string, actor: StaffActor): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const moved = await tx.business.updateMany({ where: { id, deletedAt: null }, data: { deletedAt: this.clock.now(), active: false } });
      if (moved.count !== 1) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      await auditInTx(tx, actor, { action: 'BUSINESS_DELETED', entity: 'business', entityId: id, diff: {} });
    });
  }

  // ── Helpers ───────────────────────────────────────────────────────────────────────────────

  private async checked(input: BusinessInput): Promise<Prisma.BusinessUncheckedCreateInput> {
    const fields = businessErrors(
      {
        name: input.name,
        address: input.address,
        phone: input.phone ?? null,
        website: input.website ?? null,
        lat: input.lat ?? null,
        lng: input.lng ?? null,
        sourceNote: input.sourceNote,
        sourceCheckedOn: input.sourceCheckedOn,
      },
      istanbulDate(this.clock.now()),
    );
    if (fields.length) throw invalid(...fields);
    if (!(await this.prisma.businessCategory.findUnique({ where: { id: input.categoryId }, select: { id: true } }))) throw invalid('categoryId');
    if (input.neighborhoodId && !(await this.prisma.neighborhood.findUnique({ where: { id: input.neighborhoodId }, select: { id: true } }))) {
      throw new ApiError('NEIGHBORHOOD_NOT_FOUND', HttpStatus.BAD_REQUEST);
    }
    return {
      categoryId: input.categoryId,
      name: input.name.trim(),
      description: input.description?.trim() || null,
      address: input.address.trim(),
      neighborhoodId: input.neighborhoodId ?? null,
      lat: input.lat ?? null,
      lng: input.lng ?? null,
      phone: input.phone ? normalizeBusinessPhone(input.phone) : null,
      website: input.website?.trim() || null,
      hoursText: input.hoursText?.trim() || null,
      sourceNote: input.sourceNote.trim(),
      sourceCheckedOn: new Date(`${input.sourceCheckedOn}T00:00:00Z`),
      active: input.active ?? true,
    };
  }

  private async writeCategory<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') throw new ApiError('DIRECTORY_CATEGORY_EXISTS', HttpStatus.CONFLICT);
      throw err;
    }
  }

  private async adminCategory(id: string): Promise<AdminCategoryView> {
    return (await this.adminCategories()).find((c) => c.id === id)!;
  }

  private async views(rows: BusinessRow[]): Promise<BusinessView[]> {
    const ids = [...new Set(rows.flatMap((r) => (r.neighborhoodId ? [r.neighborhoodId] : [])))];
    const hoods = ids.length ? await this.prisma.neighborhood.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }) : [];
    const names = new Map(hoods.map((h) => [h.id, h.name]));
    return rows.map((r) => ({
      id: r.id,
      categoryId: r.categoryId,
      categoryName: r.category.name,
      name: r.name,
      description: r.description,
      address: r.address,
      neighborhoodId: r.neighborhoodId,
      neighborhoodName: r.neighborhoodId ? (names.get(r.neighborhoodId) ?? null) : null,
      lat: r.lat,
      lng: r.lng,
      phone: r.phone,
      website: r.website,
      hoursText: r.hoursText,
      checkedOn: dateOnly(r.sourceCheckedOn),
    }));
  }

  private async adminViews(rows: BusinessRow[]): Promise<AdminBusinessView[]> {
    const base = await this.views(rows);
    return base.map((v, i) => ({ ...v, sourceNote: rows[i].sourceNote, active: rows[i].active, updatedAt: rows[i].updatedAt }));
  }
}

import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { geoErrors } from '../common/geo';
import { istanbulDate } from '../common/istanbul-time';
import { auditInTx, StaffActor } from '../common/tx-audit';
import type { Prisma } from '../generated/prisma/client';
import type { PoiCategory } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import type { MapCategory } from './poi.dto';

export interface MapItem {
  id: string;
  kind: 'POI' | 'PHARMACY' | 'MARKET';
  category: MapCategory;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  phone: string | null;
  openingHours: string | null;
  description: string | null;
  imageUrl: string | null;
  neighborhood: { id: string; name: string } | null;
  sourceCheckedOn: string | null;
}

export interface AdminPoiItem extends MapItem {
  source: string;
  active: boolean;
  updatedAt: Date;
}

export interface PoiInput {
  name?: string;
  category?: PoiCategory;
  address?: string | null;
  lat?: number;
  lng?: number;
  phone?: string | null;
  openingHours?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  neighborhoodId?: string | null;
  source?: string;
  sourceCheckedOn?: string;
  active?: boolean;
}

const POI_SELECT = {
  id: true,
  name: true,
  category: true,
  address: true,
  lat: true,
  lng: true,
  phone: true,
  openingHours: true,
  description: true,
  imageUrl: true,
  source: true,
  sourceCheckedOn: true,
  active: true,
  updatedAt: true,
  neighborhoodId: true,
  neighborhood: { select: { id: true, name: true } },
} as const;
type PoiRow = Prisma.PoiGetPayload<{ select: typeof POI_SELECT }>;

/** Fields whose change makes the old "checked on" date meaningless (K-084). */
const VERIFIED_FIELDS = ['address', 'lat', 'lng', 'phone', 'openingHours'] as const;
const FIELDS = [
  'name',
  'category',
  'address',
  'lat',
  'lng',
  'phone',
  'openingHours',
  'description',
  'imageUrl',
  'neighborhoodId',
  'source',
  'sourceCheckedOn',
  'active',
] as const;

const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
const trimOrNull = (v: string | null | undefined) => (v === undefined ? undefined : v === null ? null : v.trim() || null);
const comparable = (v: unknown) => (v instanceof Date ? v.toISOString() : v);

function invalid(fields: string[]): ApiError {
  return new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields });
}

/** Map and points of interest (CLAUDE.md §6.7, docs/KARARLAR.md K-084). */
@Injectable()
export class PoiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  /** Map layers. Pharmacies and market places come from their own tables (one source of truth). */
  async map(q: { category?: MapCategory[]; neighborhoodId?: string }): Promise<{ configured: boolean; items: MapItem[] }> {
    const wanted = (c: MapCategory) => !q.category?.length || q.category.includes(c);
    const poiCategories = (q.category?.length ? q.category : null)?.filter((c) => c !== 'PHARMACY' && c !== 'MARKET_PLACE');
    const hood = q.neighborhoodId ? { neighborhoodId: q.neighborhoodId } : {};
    const located = { lat: { not: null }, lng: { not: null } };

    const [configured, pois, pharmacies, markets] = await Promise.all([
      this.prisma.poi.count({ where: { active: true } }).then((n) => n > 0),
      poiCategories && !poiCategories.length
        ? Promise.resolve([])
        : this.prisma.poi.findMany({
            where: { active: true, ...hood, ...(poiCategories ? { category: { in: poiCategories } } : {}) },
            select: POI_SELECT,
            orderBy: [{ category: 'asc' }, { name: 'asc' }],
          }),
      wanted('PHARMACY')
        ? this.prisma.pharmacy.findMany({
            where: { active: true, ...hood, ...located },
            select: { id: true, name: true, address: true, lat: true, lng: true, phones: true, sourceCheckedAt: true, neighborhood: { select: { id: true, name: true } } },
            orderBy: { name: 'asc' },
          })
        : Promise.resolve([]),
      wanted('MARKET_PLACE')
        ? this.prisma.market.findMany({
            where: { active: true, ...hood, ...located },
            select: { id: true, name: true, address: true, lat: true, lng: true, description: true, sourceCheckedAt: true, neighborhood: { select: { id: true, name: true } } },
            orderBy: { name: 'asc' },
          })
        : Promise.resolve([]),
    ]);

    return {
      configured,
      items: [
        ...pois.map((p) => this.toMapItem(p)),
        ...pharmacies.map(
          (p): MapItem => ({
            id: p.id,
            kind: 'PHARMACY',
            category: 'PHARMACY',
            name: p.name,
            address: p.address,
            lat: p.lat as number,
            lng: p.lng as number,
            phone: p.phones[0] ?? null,
            openingHours: null,
            description: null,
            imageUrl: null,
            neighborhood: p.neighborhood,
            sourceCheckedOn: p.sourceCheckedAt ? istanbulDate(p.sourceCheckedAt) : null,
          }),
        ),
        ...markets.map(
          (m): MapItem => ({
            id: m.id,
            kind: 'MARKET',
            category: 'MARKET_PLACE',
            name: m.name,
            address: m.address,
            lat: m.lat as number,
            lng: m.lng as number,
            phone: null,
            openingHours: null,
            description: m.description,
            imageUrl: null,
            neighborhood: m.neighborhood,
            sourceCheckedOn: m.sourceCheckedAt ? istanbulDate(m.sourceCheckedAt) : null,
          }),
        ),
      ],
    };
  }

  async one(id: string): Promise<MapItem> {
    const row = await this.prisma.poi.findFirst({ where: { id, active: true }, select: POI_SELECT });
    if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return this.toMapItem(row);
  }

  // ── Panel ─────────────────────────────────────────────────────────────────────────────────

  async adminList(q: { q?: string; category?: PoiCategory; active?: boolean; limit: number; offset: number }): Promise<{ total: number; items: AdminPoiItem[] }> {
    const text = q.q?.trim();
    const where: Prisma.PoiWhereInput = {
      ...(q.category ? { category: q.category } : {}),
      ...(q.active !== undefined ? { active: q.active } : {}),
      ...(text ? { OR: [{ name: { contains: text, mode: 'insensitive' } }, { address: { contains: text, mode: 'insensitive' } }] } : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.poi.count({ where }),
      this.prisma.poi.findMany({ where, select: POI_SELECT, orderBy: [{ category: 'asc' }, { name: 'asc' }], skip: q.offset, take: q.limit }),
    ]);
    return { total, items: rows.map((r) => this.toAdminItem(r)) };
  }

  async adminOne(id: string): Promise<AdminPoiItem> {
    const row = await this.prisma.poi.findUnique({ where: { id }, select: POI_SELECT });
    if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return this.toAdminItem(row);
  }

  async create(input: PoiInput, actor: StaffActor): Promise<AdminPoiItem> {
    const values = this.normalize(input);
    await this.validate(values);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.poi.create({
        data: { ...(values as Prisma.PoiUncheckedCreateInput), createdById: actor.actorId },
        select: POI_SELECT,
      });
      const view = this.toAdminItem(row);
      await auditInTx(tx, actor, { action: 'POI_CREATED', entity: 'poi', entityId: row.id, diff: { after: view } });
      return view;
    });
  }

  async update(id: string, patch: PoiInput, actor: StaffActor): Promise<AdminPoiItem> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.poi.findUnique({ where: { id } });
      if (!current) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      const values = this.normalize(patch);
      const before: Record<string, unknown> = {};
      const after: Record<string, unknown> = {};
      for (const k of FIELDS) {
        if (!(k in values)) continue;
        const next = (values as Record<string, unknown>)[k];
        if (comparable(next) !== comparable(current[k])) {
          before[k] = current[k];
          after[k] = next;
        }
      }
      // A new phone or location with the old "verified on" date would claim a check that never happened.
      if (VERIFIED_FIELDS.some((k) => k in after) && !('sourceCheckedOn' in after)) throw invalid(['sourceCheckedOn']);
      await this.validate({ ...current, ...values });
      if (!Object.keys(after).length) return this.toAdminItem(await tx.poi.findUniqueOrThrow({ where: { id }, select: POI_SELECT }));
      const row = await tx.poi.update({ where: { id }, data: after, select: POI_SELECT });
      await auditInTx(tx, actor, { action: 'POI_UPDATED', entity: 'poi', entityId: id, diff: { before, after } });
      return this.toAdminItem(row);
    });
  }

  /** Hard delete (nothing references a POI); hiding is `active: false`. The audit row keeps the record. */
  async remove(id: string, actor: StaffActor): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.poi.findUnique({ where: { id }, select: POI_SELECT });
      if (!current) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      await tx.poi.delete({ where: { id } });
      await auditInTx(tx, actor, { action: 'POI_DELETED', entity: 'poi', entityId: id, diff: { before: this.toAdminItem(current) } });
    });
  }

  // ── helpers ───────────────────────────────────────────────────────────────────────────────

  private normalize(p: PoiInput): Partial<PoiInputValues> {
    const out: Record<string, unknown> = {};
    const set = (k: string, v: unknown) => {
      if (v !== undefined) out[k] = v;
    };
    set('name', p.name?.trim());
    set('category', p.category);
    set('address', trimOrNull(p.address));
    set('lat', p.lat);
    set('lng', p.lng);
    set('phone', trimOrNull(p.phone));
    set('openingHours', trimOrNull(p.openingHours));
    set('description', trimOrNull(p.description));
    set('imageUrl', trimOrNull(p.imageUrl));
    set('neighborhoodId', p.neighborhoodId);
    set('source', p.source?.trim());
    set('sourceCheckedOn', p.sourceCheckedOn === undefined ? undefined : new Date(`${p.sourceCheckedOn}T00:00:00Z`));
    set('active', p.active);
    return out;
  }

  private async validate(v: Partial<PoiInputValues>): Promise<void> {
    const errors = geoErrors(v.lat ?? null, v.lng ?? null);
    const checked = v.sourceCheckedOn;
    if (checked && (Number.isNaN(checked.getTime()) || day(checked)! > istanbulDate(this.clock.now()))) errors.push('sourceCheckedOn');
    if (errors.length) throw invalid(errors);
    if (v.neighborhoodId && !(await this.prisma.neighborhood.count({ where: { id: v.neighborhoodId } }))) throw invalid(['neighborhoodId']);
  }

  private toMapItem(r: PoiRow): MapItem {
    return {
      id: r.id,
      kind: 'POI',
      category: r.category,
      name: r.name,
      address: r.address,
      lat: r.lat,
      lng: r.lng,
      phone: r.phone,
      openingHours: r.openingHours,
      description: r.description,
      imageUrl: r.imageUrl,
      neighborhood: r.neighborhood,
      sourceCheckedOn: day(r.sourceCheckedOn),
    };
  }

  private toAdminItem(r: PoiRow): AdminPoiItem {
    return { ...this.toMapItem(r), source: r.source, active: r.active, updatedAt: r.updatedAt };
  }
}

interface PoiInputValues {
  name: string;
  category: PoiCategory;
  address: string | null;
  lat: number;
  lng: number;
  phone: string | null;
  openingHours: string | null;
  description: string | null;
  imageUrl: string | null;
  neighborhoodId: string | null;
  source: string;
  sourceCheckedOn: Date;
  active: boolean;
}

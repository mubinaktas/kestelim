import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { istanbulDate } from '../common/istanbul-time';
import { auditInTx, StaffActor } from '../common/tx-audit';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { expiryOf, FEATURE_KEY, noticeErrors, textFieldErrors } from './obituary-rules';

type Row = Prisma.ObituaryNoticeGetPayload<object>;

export interface ObituaryInput {
  deceasedName: string;
  birthYear?: number | null;
  neighborhoodId?: string | null;
  message?: string | null;
  funeralAt?: string | null;
  funeralPlace?: string | null;
  burialPlace?: string | null;
  condolencePlace?: string | null;
  familyConsentNote: string;
  familyConsentOn: string;
}
export type ObituaryPatch = Partial<ObituaryInput>;

export interface ObituaryView {
  id: string;
  deceasedName: string;
  birthYear: number | null;
  neighborhoodId: string | null;
  neighborhoodName: string | null;
  message: string | null;
  funeralAt: Date | null;
  funeralPlace: string | null;
  burialPlace: string | null;
  condolencePlace: string | null;
  publishedAt: Date | null;
}
export interface AdminObituaryView extends ObituaryView {
  status: Row['status'];
  familyConsentNote: string;
  familyConsentOn: string;
  expiresAt: Date | null;
  createdById: string;
  publishedById: string | null;
  withdrawnAt: Date | null;
  withdrawReason: string | null;
  createdAt: Date;
}
export interface FeatureView {
  enabled: boolean;
  approvalNote: string | null;
  changedAt: Date | null;
}

const dateOnly = (d: Date): string => d.toISOString().slice(0, 10);
const invalid = (...fields: string[]): ApiError => new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields });
const TEXT_FIELDS = ['message', 'funeralPlace', 'burialPlace', 'condolencePlace', 'deceasedName'] as const;

/**
 * Obituary notices (CLAUDE.md §6.7; docs/KARARLAR.md K-121): infrastructure only. Off by default; staff enter
 * notices on the family's written request; publishing needs a second person.
 */
@Injectable()
export class ObituariesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  // ── Feature switch ────────────────────────────────────────────────────────────────────────

  async feature(): Promise<FeatureView> {
    const f = await this.prisma.featureFlag.findUnique({ where: { key: FEATURE_KEY } });
    const note = f?.payload && typeof f.payload === 'object' && !Array.isArray(f.payload) ? f.payload.approvalNote : null;
    return { enabled: f?.enabled ?? false, approvalNote: typeof note === 'string' ? note : null, changedAt: f?.updatedAt ?? null };
  }

  /** Opening needs the reference of the municipality's written approval; closing takes every notice offline at once. */
  async setFeature(enabled: boolean, approvalNote: string | undefined, actor: StaffActor): Promise<FeatureView> {
    if (enabled && !approvalNote?.trim()) throw invalid('approvalNote');
    const payload = enabled ? { approvalNote: approvalNote!.trim() } : undefined;
    await this.prisma.$transaction(async (tx) => {
      await tx.featureFlag.upsert({
        where: { key: FEATURE_KEY },
        create: { key: FEATURE_KEY, enabled, description: 'Vefat ilanları (belediye onayı ile)', payload },
        update: { enabled, ...(payload ? { payload } : {}) },
      });
      await auditInTx(tx, actor, { action: enabled ? 'OBITUARIES_ENABLED' : 'OBITUARIES_DISABLED', entity: 'feature_flag', entityId: FEATURE_KEY, diff: { enabled, approvalNote: approvalNote ?? null } });
    });
    return this.feature();
  }

  // ── Public ────────────────────────────────────────────────────────────────────────────────

  async list(): Promise<{ enabled: boolean; items: ObituaryView[] }> {
    if (!(await this.feature()).enabled) return { enabled: false, items: [] };
    const rows = await this.prisma.obituaryNotice.findMany({
      where: { deletedAt: null, status: 'PUBLISHED', expiresAt: { gt: this.clock.now() } },
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
      take: 100,
    });
    return { enabled: true, items: await this.views(rows) };
  }

  async detail(id: string): Promise<ObituaryView> {
    if (!(await this.feature()).enabled) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    const row = await this.prisma.obituaryNotice.findFirst({ where: { id, deletedAt: null, status: 'PUBLISHED', expiresAt: { gt: this.clock.now() } } });
    if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return (await this.views([row]))[0];
  }

  // ── Panel ─────────────────────────────────────────────────────────────────────────────────

  async adminList(status?: Row['status']): Promise<AdminObituaryView[]> {
    const rows = await this.prisma.obituaryNotice.findMany({
      where: { deletedAt: null, ...(status ? { status } : {}) },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 200,
    });
    return this.adminViews(rows);
  }

  async adminOne(id: string): Promise<AdminObituaryView> {
    const row = await this.prisma.obituaryNotice.findFirst({ where: { id, deletedAt: null } });
    if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return (await this.adminViews([row]))[0];
  }

  /** Drafts may be prepared while the feature is off. */
  async create(input: ObituaryInput, actor: StaffActor): Promise<AdminObituaryView> {
    const data = await this.checked(input);
    const row = await this.prisma.$transaction(async (tx) => {
      const n = await tx.obituaryNotice.create({ data: { ...data, createdById: actor.actorId } });
      await auditInTx(tx, actor, { action: 'OBITUARY_CREATED', entity: 'obituary_notice', entityId: n.id, diff: { familyConsentNote: data.familyConsentNote } });
      return n;
    });
    return this.adminOne(row.id);
  }

  async update(id: string, patch: ObituaryPatch, actor: StaffActor): Promise<AdminObituaryView> {
    const before = await this.prisma.obituaryNotice.findFirst({ where: { id, deletedAt: null } });
    if (!before) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    if (before.status !== 'DRAFT') throw new ApiError('OBITUARY_NOT_DRAFT', HttpStatus.CONFLICT);
    const defined = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)) as ObituaryPatch;
    const data = await this.checked({
      deceasedName: before.deceasedName,
      birthYear: before.birthYear,
      neighborhoodId: before.neighborhoodId,
      message: before.message,
      funeralAt: before.funeralAt?.toISOString() ?? null,
      funeralPlace: before.funeralPlace,
      burialPlace: before.burialPlace,
      condolencePlace: before.condolencePlace,
      familyConsentNote: before.familyConsentNote,
      familyConsentOn: dateOnly(before.familyConsentOn),
      ...defined,
    });
    await this.prisma.$transaction(async (tx) => {
      await tx.obituaryNotice.update({ where: { id }, data });
      await auditInTx(tx, actor, { action: 'OBITUARY_UPDATED', entity: 'obituary_notice', entityId: id, diff: { fields: Object.keys(defined) } });
    });
    return this.adminOne(id);
  }

  /** Four eyes: not by the author, and only while the feature is open. */
  async publish(id: string, actor: StaffActor): Promise<AdminObituaryView> {
    if (!(await this.feature()).enabled) throw new ApiError('OBITUARY_DISABLED', HttpStatus.CONFLICT);
    const now = this.clock.now();
    await this.prisma.$transaction(async (tx) => {
      const n = await tx.obituaryNotice.findFirst({ where: { id, deletedAt: null } });
      if (!n) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      if (n.status !== 'DRAFT') throw new ApiError('OBITUARY_NOT_DRAFT', HttpStatus.CONFLICT);
      if (n.createdById === actor.actorId) throw new ApiError('OBITUARY_SELF_PUBLISH', HttpStatus.FORBIDDEN);
      const moved = await tx.obituaryNotice.updateMany({
        where: { id, status: 'DRAFT' },
        data: { status: 'PUBLISHED', publishedAt: now, publishedById: actor.actorId, expiresAt: expiryOf(n.funeralAt, now) },
      });
      if (moved.count !== 1) throw new ApiError('OBITUARY_NOT_DRAFT', HttpStatus.CONFLICT);
      await auditInTx(tx, actor, { action: 'OBITUARY_PUBLISHED', entity: 'obituary_notice', entityId: id, diff: { author: n.createdById } });
    });
    return this.adminOne(id);
  }

  /** Family request or mistake: off the public board at once (any staff of the content roles; no second person needed). */
  async withdraw(id: string, reason: string, actor: StaffActor): Promise<AdminObituaryView> {
    await this.prisma.$transaction(async (tx) => {
      const moved = await tx.obituaryNotice.updateMany({
        where: { id, deletedAt: null, status: 'PUBLISHED' },
        data: { status: 'WITHDRAWN', withdrawnAt: this.clock.now(), withdrawReason: reason.trim() },
      });
      if (moved.count !== 1) {
        const exists = await tx.obituaryNotice.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
        throw exists ? new ApiError('OBITUARY_NOT_PUBLISHED', HttpStatus.CONFLICT) : new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      }
      await auditInTx(tx, actor, { action: 'OBITUARY_WITHDRAWN', entity: 'obituary_notice', entityId: id, diff: { reason } });
    });
    return this.adminOne(id);
  }

  /** Drafts only. */
  async remove(id: string, actor: StaffActor): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const moved = await tx.obituaryNotice.updateMany({ where: { id, deletedAt: null, status: 'DRAFT' }, data: { deletedAt: this.clock.now() } });
      if (moved.count !== 1) {
        const exists = await tx.obituaryNotice.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
        throw exists ? new ApiError('OBITUARY_NOT_DRAFT', HttpStatus.CONFLICT) : new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      }
      await auditInTx(tx, actor, { action: 'OBITUARY_DELETED', entity: 'obituary_notice', entityId: id, diff: {} });
    });
  }

  // ── Helpers ───────────────────────────────────────────────────────────────────────────────

  private async checked(input: ObituaryInput): Promise<Omit<Prisma.ObituaryNoticeUncheckedCreateInput, 'createdById'>> {
    const today = istanbulDate(this.clock.now());
    const fields = [
      ...noticeErrors({ deceasedName: input.deceasedName, birthYear: input.birthYear ?? null, familyConsentNote: input.familyConsentNote, familyConsentOn: input.familyConsentOn }, today),
      ...textFieldErrors(Object.fromEntries(TEXT_FIELDS.map((f) => [f, input[f]]))),
    ];
    if (fields.length) throw invalid(...new Set(fields));
    if (input.neighborhoodId && !(await this.prisma.neighborhood.findUnique({ where: { id: input.neighborhoodId }, select: { id: true } }))) {
      throw new ApiError('NEIGHBORHOOD_NOT_FOUND', HttpStatus.BAD_REQUEST);
    }
    const trim = (v: string | null | undefined): string | null => v?.trim() || null;
    return {
      deceasedName: input.deceasedName.trim(),
      birthYear: input.birthYear ?? null,
      neighborhoodId: input.neighborhoodId ?? null,
      message: trim(input.message),
      funeralAt: input.funeralAt ? new Date(input.funeralAt) : null,
      funeralPlace: trim(input.funeralPlace),
      burialPlace: trim(input.burialPlace),
      condolencePlace: trim(input.condolencePlace),
      familyConsentNote: input.familyConsentNote.trim(),
      familyConsentOn: new Date(`${input.familyConsentOn}T00:00:00Z`),
    };
  }

  private async views(rows: Row[]): Promise<ObituaryView[]> {
    const ids = [...new Set(rows.flatMap((r) => (r.neighborhoodId ? [r.neighborhoodId] : [])))];
    const hoods = ids.length ? await this.prisma.neighborhood.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }) : [];
    const names = new Map(hoods.map((h) => [h.id, h.name]));
    return rows.map((r) => ({
      id: r.id,
      deceasedName: r.deceasedName,
      birthYear: r.birthYear,
      neighborhoodId: r.neighborhoodId,
      neighborhoodName: r.neighborhoodId ? (names.get(r.neighborhoodId) ?? null) : null,
      message: r.message,
      funeralAt: r.funeralAt,
      funeralPlace: r.funeralPlace,
      burialPlace: r.burialPlace,
      condolencePlace: r.condolencePlace,
      publishedAt: r.publishedAt,
    }));
  }

  private async adminViews(rows: Row[]): Promise<AdminObituaryView[]> {
    const base = await this.views(rows);
    return base.map((v, i) => ({
      ...v,
      status: rows[i].status,
      familyConsentNote: rows[i].familyConsentNote,
      familyConsentOn: dateOnly(rows[i].familyConsentOn),
      expiresAt: rows[i].expiresAt,
      createdById: rows[i].createdById,
      publishedById: rows[i].publishedById,
      withdrawnAt: rows[i].withdrawnAt,
      withdrawReason: rows[i].withdrawReason,
      createdAt: rows[i].createdAt,
    }));
  }
}

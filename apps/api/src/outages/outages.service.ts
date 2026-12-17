import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { auditInTx, StaffActor } from '../common/tx-audit';
import type { Outage, Prisma } from '../generated/prisma/client';
import type { OutageUtility } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { LOOKAHEAD_MS, outageStatus, OutageStatus, outageTimeErrors, RECENT_MS, sortOutages } from './outage-rules';

export interface OutageItem {
  id: string;
  utility: OutageUtility;
  title: string;
  description: string;
  provider: string;
  providerPhone: string | null;
  neighborhoodIds: string[];
  districtWide: boolean;
  affectedArea: string | null;
  startsAt: Date;
  endsAt: Date | null;
  resolvedAt: Date | null;
  status: OutageStatus;
  urgent: boolean;
}

export interface AdminOutageItem extends OutageItem {
  source: string;
  pushRequestedAt: Date | null;
  pushSentAt: Date | null;
  pushRecipients: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface OutageInput {
  utility?: OutageUtility;
  title?: string;
  description?: string;
  provider?: string;
  providerPhone?: string | null;
  neighborhoodIds?: string[];
  affectedArea?: string | null;
  startsAt?: string;
  endsAt?: string | null;
  source?: string;
  urgent?: boolean;
  requestPush?: boolean;
}

const FIELDS = [
  'utility',
  'title',
  'description',
  'provider',
  'providerPhone',
  'neighborhoodIds',
  'affectedArea',
  'startsAt',
  'endsAt',
  'source',
  'urgent',
] as const;

const trimOrNull = (v: string | null | undefined) => (v === undefined ? undefined : v === null ? null : v.trim() || null);
const comparable = (v: unknown) => (v instanceof Date ? v.toISOString() : Array.isArray(v) ? [...(v as string[])].sort().join(',') : v);

function notFound(): ApiError {
  return new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
}

/** Water / electricity / gas outages and road works (CLAUDE.md §6.7, K-086). */
@Injectable()
export class OutagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  /** Current, upcoming (14 days) and just-finished (24 h) outages. */
  async list(q: { neighborhoodId?: string; utility?: OutageUtility }): Promise<{ at: Date; items: OutageItem[] }> {
    const at = this.clock.now();
    const recent = new Date(at.getTime() - RECENT_MS);
    const rows = await this.prisma.outage.findMany({
      where: {
        deletedAt: null,
        startsAt: { lt: new Date(at.getTime() + LOOKAHEAD_MS) },
        // Resolved in the last 24 h, or not resolved and not more than 24 h past its expected end.
        AND: [
          { OR: [{ resolvedAt: { gt: recent } }, { resolvedAt: null, OR: [{ endsAt: null }, { endsAt: { gt: recent } }] }] },
          ...(q.neighborhoodId ? [{ OR: [{ neighborhoodIds: { isEmpty: true } }, { neighborhoodIds: { has: q.neighborhoodId } }] }] : []),
        ],
        ...(q.utility ? { utility: q.utility } : {}),
      },
    });
    return { at, items: sortOutages(rows, at).map((r) => this.toItem(r, at)) };
  }

  async one(id: string): Promise<OutageItem> {
    const row = await this.prisma.outage.findFirst({ where: { id, deletedAt: null } });
    if (!row) throw notFound();
    return this.toItem(row, this.clock.now());
  }

  // ── Panel ─────────────────────────────────────────────────────────────────────────────────

  async adminList(q: { status?: OutageStatus; limit: number; offset: number }): Promise<{ total: number; items: AdminOutageItem[] }> {
    const now = this.clock.now();
    const byStatus: Record<OutageStatus, Prisma.OutageWhereInput> = {
      RESOLVED: { resolvedAt: { not: null } },
      PLANNED: { resolvedAt: null, startsAt: { gt: now } },
      ACTIVE: { resolvedAt: null, startsAt: { lte: now }, OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      ENDED: { resolvedAt: null, endsAt: { lte: now } },
    };
    const where: Prisma.OutageWhereInput = { deletedAt: null, ...(q.status ? byStatus[q.status] : {}) };
    const [total, rows] = await Promise.all([
      this.prisma.outage.count({ where }),
      this.prisma.outage.findMany({ where, orderBy: [{ startsAt: 'desc' }, { id: 'asc' }], skip: q.offset, take: q.limit }),
    ]);
    return { total, items: rows.map((r) => this.toAdmin(r, now)) };
  }

  async adminOne(id: string): Promise<AdminOutageItem> {
    const row = await this.prisma.outage.findFirst({ where: { id, deletedAt: null } });
    if (!row) throw notFound();
    return this.toAdmin(row, this.clock.now());
  }

  async create(input: OutageInput, actor: StaffActor): Promise<AdminOutageItem> {
    const now = this.clock.now();
    const data = this.normalize(input);
    data.neighborhoodIds ??= [];
    await this.validate(data, now, true);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.outage.create({
        data: { ...(data as Prisma.OutageUncheckedCreateInput), createdById: actor.actorId, pushRequestedAt: input.requestPush ? now : null },
      });
      const view = this.toAdmin(row, now);
      await auditInTx(tx, actor, { action: 'OUTAGE_CREATED', entity: 'outage', entityId: row.id, diff: { after: view } });
      return view;
    });
  }

  async update(id: string, patch: OutageInput, actor: StaffActor): Promise<AdminOutageItem> {
    const now = this.clock.now();
    return this.prisma.$transaction(async (tx) => {
      const current = await this.load(tx, id);
      if (current.resolvedAt) throw new ApiError('OUTAGE_RESOLVED', HttpStatus.CONFLICT);
      const data = this.normalize(patch);
      await this.validate({ ...current, ...data }, now, false);
      const before: Record<string, unknown> = {};
      const after: Record<string, unknown> = {};
      for (const k of FIELDS) {
        if (!(k in data)) continue;
        const next = (data as Record<string, unknown>)[k];
        if (comparable(next) !== comparable(current[k])) {
          before[k] = current[k];
          after[k] = next;
        }
      }
      if (!Object.keys(after).length) return this.toAdmin(current, now);
      const row = await tx.outage.update({ where: { id }, data: after });
      await auditInTx(tx, actor, { action: 'OUTAGE_UPDATED', entity: 'outage', entityId: id, diff: { before, after } });
      return this.toAdmin(row, now);
    });
  }

  /** Staff confirm the service is back ("su verildi"). */
  async resolve(id: string, actor: StaffActor): Promise<AdminOutageItem> {
    const now = this.clock.now();
    return this.prisma.$transaction(async (tx) => {
      const current = await this.load(tx, id);
      if (current.resolvedAt) throw new ApiError('OUTAGE_RESOLVED', HttpStatus.CONFLICT);
      if (current.startsAt > now) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['startsAt'] });
      // A push not yet sent about an outage that is already over would only confuse people.
      const row = await tx.outage.update({
        where: { id },
        data: { resolvedAt: now, ...(current.pushSentAt ? {} : { pushRequestedAt: null }) },
      });
      await auditInTx(tx, actor, { action: 'OUTAGE_RESOLVED', entity: 'outage', entityId: id, diff: { resolvedAt: now } });
      return this.toAdmin(row, now);
    });
  }

  async requestPush(id: string, request: boolean, actor: StaffActor): Promise<AdminOutageItem> {
    const now = this.clock.now();
    return this.prisma.$transaction(async (tx) => {
      const current = await this.load(tx, id);
      if (current.pushSentAt) throw new ApiError('OUTAGE_PUSH_SENT', HttpStatus.CONFLICT);
      if (request && current.resolvedAt) throw new ApiError('OUTAGE_RESOLVED', HttpStatus.CONFLICT);
      if (request === (current.pushRequestedAt !== null)) return this.toAdmin(current, now);
      // Claim-safe: only while still unsent, so a withdrawal never races the dispatcher silently.
      const { count } = await tx.outage.updateMany({ where: { id, pushSentAt: null }, data: { pushRequestedAt: request ? now : null } });
      if (!count) throw new ApiError('OUTAGE_PUSH_SENT', HttpStatus.CONFLICT);
      await auditInTx(tx, actor, { action: request ? 'OUTAGE_PUSH_REQUESTED' : 'OUTAGE_PUSH_WITHDRAWN', entity: 'outage', entityId: id, diff: null });
      return this.toAdmin(await this.load(tx, id), now);
    });
  }

  /** Soft delete for wrong entries; the audit row keeps what was shown. */
  async remove(id: string, actor: StaffActor): Promise<void> {
    const now = this.clock.now();
    await this.prisma.$transaction(async (tx) => {
      const current = await this.load(tx, id);
      await tx.outage.update({ where: { id }, data: { deletedAt: now, ...(current.pushSentAt ? {} : { pushRequestedAt: null }) } });
      await auditInTx(tx, actor, { action: 'OUTAGE_DELETED', entity: 'outage', entityId: id, diff: { before: this.toAdmin(current, now) } });
    });
  }

  // ── helpers ───────────────────────────────────────────────────────────────────────────────

  private async load(tx: Prisma.TransactionClient, id: string): Promise<Outage> {
    const row = await tx.outage.findFirst({ where: { id, deletedAt: null } });
    if (!row) throw notFound();
    return row;
  }

  private normalize(p: OutageInput): Record<string, unknown> & { neighborhoodIds?: string[] } {
    const out: Record<string, unknown> = {};
    const set = (k: string, v: unknown) => {
      if (v !== undefined) out[k] = v;
    };
    set('utility', p.utility);
    set('title', p.title?.trim());
    set('description', p.description?.trim());
    set('provider', p.provider?.trim());
    set('providerPhone', trimOrNull(p.providerPhone));
    set('neighborhoodIds', p.neighborhoodIds);
    set('affectedArea', trimOrNull(p.affectedArea));
    set('startsAt', p.startsAt === undefined ? undefined : new Date(p.startsAt));
    set('endsAt', p.endsAt === undefined ? undefined : p.endsAt === null ? null : new Date(p.endsAt));
    set('source', p.source?.trim());
    set('urgent', p.urgent);
    return out;
  }

  private async validate(v: Partial<Outage>, now: Date, isNew: boolean): Promise<void> {
    const errors = outageTimeErrors({ startsAt: v.startsAt as Date, endsAt: v.endsAt ?? null }, now, { isNew });
    if (errors.length) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: errors });
    const ids = v.neighborhoodIds ?? [];
    if (ids.length && (await this.prisma.neighborhood.count({ where: { id: { in: ids } } })) !== ids.length) {
      throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['neighborhoodIds'] });
    }
  }

  private toItem(r: Outage, now: Date): OutageItem {
    return {
      id: r.id,
      utility: r.utility,
      title: r.title,
      description: r.description,
      provider: r.provider,
      providerPhone: r.providerPhone,
      neighborhoodIds: r.neighborhoodIds,
      districtWide: r.neighborhoodIds.length === 0,
      affectedArea: r.affectedArea,
      startsAt: r.startsAt,
      endsAt: r.endsAt,
      resolvedAt: r.resolvedAt,
      status: outageStatus(r, now),
      urgent: r.urgent,
    };
  }

  private toAdmin(r: Outage, now: Date): AdminOutageItem {
    return {
      ...this.toItem(r, now),
      source: r.source,
      pushRequestedAt: r.pushRequestedAt,
      pushSentAt: r.pushSentAt,
      pushRecipients: r.pushRecipients,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }
}

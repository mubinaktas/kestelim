import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { istanbulDate } from '../common/istanbul-time';
import { auditInTx, StaffActor } from '../common/tx-audit';
import type { AppContentItem, Prisma } from '../generated/prisma/client';
import type { AppContentSection } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import type { AdminAppContentItemDto, AdminAppContentPageDto, AdminAppContentQueryDto, AppContentItemDto, AppContentPageDto, AppContentPatchDto } from './app-content.dto';

const FIELDS = ['section', 'title', 'body', 'imageUrl', 'phone', 'links', 'keywords', 'place', 'startsOn', 'endsOn', 'sortOrder', 'source', 'sourceCheckedOn', 'active'] as const;
/** A new text with the old "checked on" date would claim a check that never happened (as K-084). */
const VERIFIED_FIELDS = ['body', 'phone', 'links', 'startsOn', 'endsOn'] as const;
type Values = Partial<Pick<AppContentItem, (typeof FIELDS)[number]>>;

const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
const comparable = (v: unknown) => (v instanceof Date ? v.toISOString() : v);
const asDate = (v: string | null | undefined): Date | null | undefined => (v ? new Date(`${v}T00:00:00Z`) : v === undefined ? undefined : null);
const trimmed = (v: string | null | undefined) => (typeof v === 'string' ? v.trim() || null : v);

/** "Text | address" on every line; an address is https, a telephone number, a screen of the app ("w/request") or its payment page ("pay"). */
const LINK = /^[^|]{1,200} \| (https:\/\/[^\s"'<>]+|tel:[0-9+() -]{3,20}|w\/[^\s"'<>]+|pay)$/;

function invalid(fields: string[]): ApiError {
  return new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields });
}

@Injectable()
export class AppContentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  async list(section?: AppContentSection): Promise<AppContentPageDto> {
    const rows = await this.prisma.appContentItem.findMany({ where: { active: true, ...(section ? { section } : {}) }, orderBy: [{ section: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }] });
    return { items: rows.map((r) => this.toItem(r)) };
  }

  async adminList(q: AdminAppContentQueryDto): Promise<AdminAppContentPageDto> {
    const text = q.q?.trim();
    const has = { contains: text, mode: 'insensitive' } as const;
    const where: Prisma.AppContentItemWhereInput = {
      ...(q.section ? { section: q.section } : {}),
      ...(q.active !== undefined ? { active: q.active } : {}),
      ...(text ? { OR: [{ title: has }, { body: has }, { place: has }, { keywords: has }] } : {}),
    };
    const [total, rows, counts] = await Promise.all([
      this.prisma.appContentItem.count({ where }),
      this.prisma.appContentItem.findMany({ where, orderBy: [{ section: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }], skip: q.offset, take: q.limit }),
      this.prisma.appContentItem.groupBy({ by: ['section', 'active'], _count: { _all: true }, orderBy: { section: 'asc' } }),
    ]);
    const sections = new Map<string, { section: string; total: number; hidden: number }>();
    for (const c of counts) {
      const s = sections.get(c.section) ?? { section: c.section, total: 0, hidden: 0 };
      s.total += c._count._all;
      if (!c.active) s.hidden += c._count._all;
      sections.set(c.section, s);
    }
    return { total, items: rows.map((r) => this.toAdminItem(r)), sections: [...sections.values()] };
  }

  async create(input: AppContentPatchDto, actor: StaffActor): Promise<AdminAppContentItemDto> {
    const values = this.normalize(input);
    this.validate(values);
    return this.prisma.$transaction(async (tx) => {
      if (values.sortOrder === undefined) {
        const last = await tx.appContentItem.aggregate({ where: { section: values.section }, _max: { sortOrder: true } });
        values.sortOrder = (last._max.sortOrder ?? 0) + 10;
      }
      const row = await tx.appContentItem.create({ data: { ...(values as Prisma.AppContentItemUncheckedCreateInput), createdById: actor.actorId } });
      const view = this.toAdminItem(row);
      await auditInTx(tx, actor, { action: 'APP_CONTENT_CREATED', entity: 'app_content', entityId: row.id, diff: { after: view } });
      return view;
    });
  }

  async update(id: string, patch: AppContentPatchDto, actor: StaffActor): Promise<AdminAppContentItemDto> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.appContentItem.findUnique({ where: { id } });
      if (!current) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      const values = this.normalize(patch);
      const before: Record<string, unknown> = {};
      const after: Record<string, unknown> = {};
      for (const k of FIELDS) {
        if (values[k] === undefined || comparable(values[k]) === comparable(current[k])) continue;
        before[k] = current[k];
        after[k] = values[k];
      }
      // The form always sends the day; what counts is that the sender looked at it.
      if (VERIFIED_FIELDS.some((k) => k in after) && patch.sourceCheckedOn === undefined) throw invalid(['sourceCheckedOn']);
      this.validate({ ...current, ...after });
      if (!Object.keys(after).length) return this.toAdminItem(current);
      const row = await tx.appContentItem.update({ where: { id }, data: after });
      await auditInTx(tx, actor, { action: 'APP_CONTENT_UPDATED', entity: 'app_content', entityId: id, diff: { before, after } });
      return this.toAdminItem(row);
    });
  }

  /** Hard delete; hiding is `active: false`. The audit row keeps the record. */
  async remove(id: string, actor: StaffActor): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.appContentItem.findUnique({ where: { id } });
      if (!current) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      await tx.appContentItem.delete({ where: { id } });
      await auditInTx(tx, actor, { action: 'APP_CONTENT_DELETED', entity: 'app_content', entityId: id, diff: { before: this.toAdminItem(current) } });
    });
  }

  private normalize(p: AppContentPatchDto): Values {
    const all: Values = {
      section: p.section,
      title: p.title?.trim(),
      body: p.body?.trim(),
      imageUrl: trimmed(p.imageUrl),
      phone: trimmed(p.phone),
      links: trimmed(p.links)?.split('\n').map((l) => l.trim()).filter(Boolean).join('\n') ?? trimmed(p.links),
      keywords: trimmed(p.keywords),
      place: trimmed(p.place),
      startsOn: asDate(p.startsOn),
      endsOn: asDate(p.endsOn),
      sortOrder: p.sortOrder,
      source: p.source?.trim(),
      sourceCheckedOn: asDate(p.sourceCheckedOn) ?? undefined,
      active: p.active,
    };
    return Object.fromEntries(Object.entries(all).filter(([, v]) => v !== undefined));
  }

  private validate(v: Values): void {
    const errors: string[] = [];
    if (v.title !== undefined && v.title.length < 2) errors.push('title');
    if (v.body !== undefined && v.body.length < 2) errors.push('body');
    if (v.source !== undefined && v.source.length < 3) errors.push('source');
    const bad = (d: Date | null | undefined) => !!d && Number.isNaN(d.getTime());
    for (const k of ['startsOn', 'endsOn', 'sourceCheckedOn'] as const) if (bad(v[k])) errors.push(k);
    if (!errors.length) {
      if (v.sourceCheckedOn && day(v.sourceCheckedOn)! > istanbulDate(this.clock.now())) errors.push('sourceCheckedOn');
      if (v.endsOn && (!v.startsOn || v.endsOn < v.startsOn)) errors.push('endsOn');
      // A day of the year without its date cannot be shown.
      if (v.section === 'DAY' && !v.startsOn) errors.push('startsOn');
      if (v.section === 'PHOTO' && !v.imageUrl) errors.push('imageUrl');
      if (v.links && !v.links.split('\n').every((l) => LINK.test(l))) errors.push('links');
    }
    if (errors.length) throw invalid(errors);
  }

  private toItem(r: AppContentItem): AppContentItemDto {
    const { id, key, section, title, body, imageUrl, phone, links, keywords, place, sortOrder, updatedAt } = r;
    return { id, key, section, title, body, imageUrl, phone, links, keywords, place, startsOn: day(r.startsOn), endsOn: day(r.endsOn), sortOrder, updatedAt };
  }

  private toAdminItem(r: AppContentItem): AdminAppContentItemDto {
    return { ...this.toItem(r), source: r.source, sourceCheckedOn: day(r.sourceCheckedOn)!, active: r.active };
  }
}

import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { istanbulDate, istanbulDayBounds } from '../common/istanbul-time';
import { ErrorCode } from '../common/messages.tr';
import { redactValue } from '../common/redact';
import { sanitizeImage, UnsupportedImageError } from '../complaints/media/image-sanitizer';
import { Prisma } from '../generated/prisma/client';
import { addDays } from '../markets/market-day';
import { PrismaService } from '../prisma/prisma.service';
import { ObjectStorage } from '../storage/object-storage';
import { ContentArea, ContentCacheInvalidator } from './content-cache';
import {
  checkCoordinates,
  checkException,
  checkPhotoRights,
  checkPublishWindow,
  checkScheduleRule,
  checkSourceDate,
  ContentRuleError,
  ExceptionInput,
  formatClock,
  PhotoLicense,
  ScheduleRuleInput,
} from './content-rules';

export interface StaffActor {
  actorId: string;
  ip: string | null;
  userAgent: string | null;
}

type Tx = Prisma.TransactionClient;

// ─── Views returned to the panel ─────────────────────────────────────────────────────────────

export interface ScheduleRuleView {
  id: string;
  weekday: number;
  opensAt: string;
  closesAt: string;
  activeFrom: string;
  activeTo: string | null;
}

export interface MarketExceptionView {
  id: string;
  date: string;
  type: 'CANCELLED' | 'MOVED' | 'TIME_CHANGED';
  note: string;
  movedAddress: string | null;
  movedLat: number | null;
  movedLng: number | null;
  newOpensAt: string | null;
  newClosesAt: string | null;
}

export interface AdminMarketView {
  id: string;
  name: string;
  neighborhoodId: string | null;
  address: string;
  lat: number | null;
  lng: number | null;
  description: string | null;
  transportInfo: string | null;
  active: boolean;
  source: string | null;
  sourceCheckedAt: Date | null;
  schedule: ScheduleRuleView[];
  /** From a week ago onwards; older ones stay in the database and the audit log. */
  exceptions: MarketExceptionView[];
}

export type AnnouncementTypeValue = 'ANNOUNCEMENT' | 'OUTAGE' | 'EVENT' | 'EMERGENCY';
export type PublishState = 'SCHEDULED' | 'LIVE' | 'ENDED';

export interface AdminAnnouncementView {
  id: string;
  title: string;
  body: string;
  imageUrl: string | null;
  type: AnnouncementTypeValue;
  publishStartAt: Date;
  publishEndAt: Date | null;
  targetNeighborhoodIds: string[];
  state: PublishState;
  pushRequestedAt: Date | null;
  pushSentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminContactView {
  id: string;
  name: string;
  number: string;
  category: string;
  sortOrder: number;
  source: string | null;
  sourceCheckedAt: Date | null;
}

export interface AdminNeighborhoodView {
  id: string;
  name: string;
  muhtarName: string | null;
  muhtarPhone: string | null;
  muhtarAddress: string | null;
  muhtarPhotoUrl: string | null;
  lat: number | null;
  lng: number | null;
  source: string | null;
  sourceCheckedAt: Date | null;
}

export interface AdminGalleryView {
  id: string;
  title: string;
  locationName: string | null;
  photographer: string;
  license: PhotoLicense;
  licenseNote: string | null;
  sourceUrl: string | null;
  active: boolean;
  sortOrder: number;
  lat: number | null;
  lng: number | null;
  /** Short-lived signed URL for the panel preview; null when storage is off. */
  previewUrl: string | null;
}

// ─── Inputs ──────────────────────────────────────────────────────────────────────────────────

export interface MarketInput {
  name: string;
  neighborhoodId: string | null;
  address: string;
  lat: number | null;
  lng: number | null;
  description: string | null;
  transportInfo: string | null;
  source: string;
  sourceCheckedOn: string;
}

export interface AnnouncementInput {
  title: string;
  body: string;
  imageUrl: string | null;
  type: AnnouncementTypeValue;
  publishStartAt: Date;
  publishEndAt: Date | null;
  targetNeighborhoodIds: string[];
  requestPush: boolean;
}

export interface ContactInput {
  name: string;
  number: string;
  category: string;
  sortOrder?: number;
  source: string;
  sourceCheckedOn: string;
}

export interface NeighborhoodInput {
  name: string;
  muhtarName: string | null;
  muhtarPhone: string | null;
  muhtarAddress: string | null;
  muhtarPhotoUrl: string | null;
  lat: number | null;
  lng: number | null;
  source: string;
  sourceCheckedOn: string;
}

export interface GalleryInput {
  title: string;
  locationName: string | null;
  photographer: string;
  license: PhotoLicense;
  licenseNote: string | null;
  sourceUrl: string | null;
  sortOrder?: number;
  lat: number | null;
  lng: number | null;
  active?: boolean;
}

const PREVIEW_TTL_SECONDS = 600;
const MUHTAR_FIELDS = ['muhtarName', 'muhtarPhone', 'muhtarAddress', 'muhtarPhotoUrl'] as const;

const dateColumn = (day: string) => new Date(`${day}T00:00:00.000Z`);
const dayOf = (d: Date) => d.toISOString().slice(0, 10);

const notFound = () => new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
const conflict = (code: ErrorCode) => new ApiError(code, HttpStatus.CONFLICT);
const isUniqueViolation = (err: unknown) => err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';

function ruleError(err: unknown): never {
  if (err instanceof ContentRuleError) {
    throw new ApiError(err.code, HttpStatus.BAD_REQUEST, { fields: err.fields });
  }
  throw err;
}

function rules<T>(fn: () => T): T {
  try {
    return fn();
  } catch (err) {
    return ruleError(err);
  }
}

/** Only the fields whose value actually changes; drives both the update and the audit diff. */
function changes(before: object, patch: object) {
  const b: Record<string, unknown> = {};
  const a: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (JSON.stringify((before as Record<string, unknown>)[key]) !== JSON.stringify(value)) {
      b[key] = (before as Record<string, unknown>)[key];
      a[key] = value;
    }
  }
  return { before: b, after: a, changed: Object.keys(a).length > 0 };
}

const MARKET_SELECT = {
  id: true,
  name: true,
  neighborhoodId: true,
  address: true,
  lat: true,
  lng: true,
  description: true,
  transportInfo: true,
  active: true,
  source: true,
  sourceCheckedAt: true,
} as const;

const ANNOUNCEMENT_SELECT = {
  id: true,
  title: true,
  body: true,
  imageUrl: true,
  type: true,
  publishStartAt: true,
  publishEndAt: true,
  targetNeighborhoodIds: true,
  pushRequestedAt: true,
  pushSentAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

const CONTACT_SELECT = { id: true, name: true, number: true, category: true, sortOrder: true, source: true, sourceCheckedAt: true } as const;

const NEIGHBORHOOD_SELECT = {
  id: true,
  name: true,
  muhtarName: true,
  muhtarPhone: true,
  muhtarAddress: true,
  muhtarPhotoUrl: true,
  lat: true,
  lng: true,
  source: true,
  sourceCheckedAt: true,
} as const;

const GALLERY_SELECT = {
  id: true,
  fileKey: true,
  title: true,
  locationName: true,
  photographer: true,
  license: true,
  licenseNote: true,
  sourceUrl: true,
  active: true,
  sortOrder: true,
  lat: true,
  lng: true,
} as const;

type ScheduleRow = { id: string; weekday: number; opensAtMinute: number; closesAtMinute: number; activeFrom: Date; activeTo: Date | null };
type ExceptionRow = {
  id: string;
  date: Date;
  type: MarketExceptionView['type'];
  note: string;
  movedAddress: string | null;
  movedLat: number | null;
  movedLng: number | null;
  newOpensAtMinute: number | null;
  newClosesAtMinute: number | null;
};

function toRule(r: ScheduleRow): ScheduleRuleView {
  return {
    id: r.id,
    weekday: r.weekday,
    opensAt: formatClock(r.opensAtMinute),
    closesAt: formatClock(r.closesAtMinute),
    activeFrom: dayOf(r.activeFrom),
    activeTo: r.activeTo ? dayOf(r.activeTo) : null,
  };
}

function toException(r: ExceptionRow): MarketExceptionView {
  return {
    id: r.id,
    date: dayOf(r.date),
    type: r.type,
    note: r.note,
    movedAddress: r.movedAddress,
    movedLat: r.movedLat,
    movedLng: r.movedLng,
    newOpensAt: r.newOpensAtMinute === null ? null : formatClock(r.newOpensAtMinute),
    newClosesAt: r.newClosesAtMinute === null ? null : formatClock(r.newClosesAtMinute),
  };
}

/**
 * Panel content management (CLAUDE.md §8.1 "İçerik yönetimi"; docs/KARARLAR.md K-080): markets
 * and their weekly schedule and exceptions, announcements, emergency numbers, neighborhoods and
 * muhtars, and the landscape gallery. Every write is stored together with its audit_logs row
 * (before/after of the changed fields), or not at all; afterwards cached public answers for the
 * area are invalidated.
 */
@Injectable()
export class ContentAdminService {
  private readonly logger = new Logger(ContentAdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly cache: ContentCacheInvalidator,
    private readonly storage: ObjectStorage,
  ) {}

  // ─── shared write path ──────────────────────────────────────────────────────────────────

  private async write<T>(
    area: ContentArea,
    actor: StaffActor,
    audit: { action: string; entity: string },
    fn: (tx: Tx) => Promise<{ result: T; entityId: string; diff: Record<string, unknown> }>,
  ): Promise<T> {
    let out: T;
    try {
      out = await this.prisma.$transaction(async (tx) => {
        const { result, entityId, diff } = await fn(tx);
        await tx.auditLog.create({
          data: {
            actorId: actor.actorId,
            action: audit.action,
            entity: audit.entity,
            entityId,
            diff: redactValue(diff) as Prisma.InputJsonValue,
            ip: actor.ip,
            userAgent: actor.userAgent ? actor.userAgent.slice(0, 512) : null,
          },
        });
        return result;
      });
    } catch (err) {
      return ruleError(err);
    }
    // A failed purge must not undo or fail a saved change; the CDN copy expires on its own (max-age).
    await this.cache.invalidate(area).catch((err: unknown) => this.logger.warn(`cache invalidation failed: ${String(err)}`));
    return out;
  }

  private today(): string {
    return istanbulDate(this.clock.now());
  }

  private sourceCheckedAt(day: string): Date {
    const checked = rules(() => checkSourceDate(day, this.today()));
    return istanbulDayBounds(checked)!.start;
  }

  private async assertNeighborhoods(ids: string[]): Promise<void> {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return;
    const found = await this.prisma.neighborhood.count({ where: { id: { in: unique } } });
    if (found !== unique.length) throw new ApiError('NEIGHBORHOOD_NOT_FOUND', HttpStatus.BAD_REQUEST);
  }

  // ─── markets ────────────────────────────────────────────────────────────────────────────

  async listMarkets(): Promise<AdminMarketView[]> {
    const rows = await this.prisma.market.findMany({ select: { id: true }, orderBy: [{ active: 'desc' }, { name: 'asc' }] });
    return Promise.all(rows.map((r) => this.market(r.id)));
  }

  async market(id: string): Promise<AdminMarketView> {
    const fromDay = dateColumn(addDays(this.today(), -7));
    const row = await this.prisma.market.findUnique({
      where: { id },
      select: {
        ...MARKET_SELECT,
        schedule: { orderBy: [{ weekday: 'asc' }, { activeFrom: 'asc' }] },
        exceptions: { where: { date: { gte: fromDay } }, orderBy: { date: 'asc' } },
      },
    });
    if (!row) throw notFound();
    const { schedule, exceptions, ...market } = row;
    return { ...market, schedule: schedule.map(toRule), exceptions: exceptions.map(toException) };
  }

  async createMarket(input: MarketInput, actor: StaffActor): Promise<AdminMarketView> {
    rules(() => checkCoordinates(input.lat, input.lng));
    await this.assertNeighborhoods(input.neighborhoodId ? [input.neighborhoodId] : []);
    const { sourceCheckedOn, ...rest } = input;
    const data = { ...rest, sourceCheckedAt: this.sourceCheckedAt(sourceCheckedOn) };
    const id = await this.write('markets', actor, { action: 'MARKET_CREATED', entity: 'market' }, async (tx) => {
      const saved = await tx.market.create({ data, select: { id: true } });
      return { result: saved.id, entityId: saved.id, diff: { after: data } };
    });
    return this.market(id);
  }

  async updateMarket(
    id: string,
    patch: Partial<MarketInput> & { active?: boolean },
    actor: StaffActor,
  ): Promise<AdminMarketView> {
    const before = await this.prisma.market.findUnique({ where: { id }, select: MARKET_SELECT });
    if (!before) throw notFound();
    const { sourceCheckedOn, ...rest } = patch;
    const next = { ...rest, ...(sourceCheckedOn !== undefined ? { sourceCheckedAt: this.sourceCheckedAt(sourceCheckedOn) } : {}) };
    rules(() => checkCoordinates(next.lat === undefined ? before.lat : next.lat, next.lng === undefined ? before.lng : next.lng));
    if (next.neighborhoodId) await this.assertNeighborhoods([next.neighborhoodId]);
    const diff = changes(before, next);
    if (!diff.changed) return this.market(id);
    await this.write('markets', actor, { action: 'MARKET_UPDATED', entity: 'market' }, async (tx) => {
      await tx.market.update({ where: { id }, data: diff.after });
      return { result: id, entityId: id, diff: { before: diff.before, after: diff.after } };
    });
    return this.market(id);
  }

  async addScheduleRule(marketId: string, input: ScheduleRuleInput, actor: StaffActor): Promise<AdminMarketView> {
    const rule = rules(() => checkScheduleRule(input));
    await this.requireMarket(marketId);
    await this.write('markets', actor, { action: 'MARKET_SCHEDULE_ADDED', entity: 'market_schedule' }, async (tx) => {
      // Two rules for the same weekday starting the same day would be ambiguous (K-051: the later start wins).
      const clash = await tx.marketSchedule.findFirst({
        where: { marketId, weekday: rule.weekday, activeFrom: dateColumn(rule.activeFrom) },
        select: { id: true },
      });
      if (clash) throw conflict('MARKET_RULE_EXISTS');
      const saved = await tx.marketSchedule.create({
        data: {
          marketId,
          weekday: rule.weekday,
          opensAtMinute: rule.opensAtMinute,
          closesAtMinute: rule.closesAtMinute,
          activeFrom: dateColumn(rule.activeFrom),
          activeTo: rule.activeTo ? dateColumn(rule.activeTo) : null,
        },
        select: { id: true },
      });
      return { result: saved.id, entityId: saved.id, diff: { marketId, after: rule } };
    });
    return this.market(marketId);
  }

  async updateScheduleRule(id: string, patch: Partial<ScheduleRuleInput>, actor: StaffActor): Promise<AdminMarketView> {
    const row = await this.prisma.marketSchedule.findUnique({ where: { id } });
    if (!row) throw notFound();
    const current = toRule(row);
    const merged = rules(() =>
      checkScheduleRule({
        weekday: patch.weekday ?? current.weekday,
        opensAt: patch.opensAt ?? current.opensAt,
        closesAt: patch.closesAt ?? current.closesAt,
        activeFrom: patch.activeFrom ?? current.activeFrom,
        activeTo: patch.activeTo === undefined ? current.activeTo : patch.activeTo,
      }),
    );
    const beforeRule = { weekday: row.weekday, opensAtMinute: row.opensAtMinute, closesAtMinute: row.closesAtMinute, activeFrom: current.activeFrom, activeTo: current.activeTo };
    const diff = changes(beforeRule, merged);
    if (!diff.changed) return this.market(row.marketId);
    await this.write('markets', actor, { action: 'MARKET_SCHEDULE_UPDATED', entity: 'market_schedule' }, async (tx) => {
      const clash = await tx.marketSchedule.findFirst({
        where: { marketId: row.marketId, weekday: merged.weekday, activeFrom: dateColumn(merged.activeFrom), id: { not: id } },
        select: { id: true },
      });
      if (clash) throw conflict('MARKET_RULE_EXISTS');
      await tx.marketSchedule.update({
        where: { id },
        data: {
          weekday: merged.weekday,
          opensAtMinute: merged.opensAtMinute,
          closesAtMinute: merged.closesAtMinute,
          activeFrom: dateColumn(merged.activeFrom),
          activeTo: merged.activeTo ? dateColumn(merged.activeTo) : null,
        },
      });
      return { result: id, entityId: id, diff: { marketId: row.marketId, before: diff.before, after: diff.after } };
    });
    return this.market(row.marketId);
  }

  async deleteScheduleRule(id: string, actor: StaffActor): Promise<void> {
    const row = await this.prisma.marketSchedule.findUnique({ where: { id } });
    if (!row) throw notFound();
    await this.write('markets', actor, { action: 'MARKET_SCHEDULE_DELETED', entity: 'market_schedule' }, async (tx) => {
      await tx.marketSchedule.delete({ where: { id } });
      return { result: undefined, entityId: id, diff: { marketId: row.marketId, before: toRule(row) } };
    });
  }

  async addException(marketId: string, input: ExceptionInput, actor: StaffActor): Promise<AdminMarketView> {
    const record = rules(() => checkException(input, this.today()));
    await this.requireMarket(marketId);
    await this.write('markets', actor, { action: 'MARKET_EXCEPTION_ADDED', entity: 'market_exception' }, async (tx) => {
      try {
        const saved = await tx.marketScheduleException.create({
          data: { ...record, marketId, date: dateColumn(record.date) },
          select: { id: true },
        });
        return { result: saved.id, entityId: saved.id, diff: { marketId, after: record } };
      } catch (err) {
        if (isUniqueViolation(err)) throw conflict('MARKET_EXCEPTION_EXISTS');
        throw err;
      }
    });
    return this.market(marketId);
  }

  async updateException(id: string, patch: Partial<ExceptionInput>, actor: StaffActor): Promise<AdminMarketView> {
    const row = await this.prisma.marketScheduleException.findUnique({ where: { id } });
    if (!row) throw notFound();
    const current = toException(row);
    const record = rules(() =>
      checkException(
        {
          date: patch.date ?? current.date,
          type: patch.type ?? current.type,
          note: patch.note ?? current.note,
          movedAddress: patch.movedAddress === undefined ? current.movedAddress : patch.movedAddress,
          movedLat: patch.movedLat === undefined ? current.movedLat : patch.movedLat,
          movedLng: patch.movedLng === undefined ? current.movedLng : patch.movedLng,
          newOpensAt: patch.newOpensAt === undefined ? current.newOpensAt : patch.newOpensAt,
          newClosesAt: patch.newClosesAt === undefined ? current.newClosesAt : patch.newClosesAt,
        },
        this.today(),
      ),
    );
    const afterFields = toException({ ...record, id, date: dateColumn(record.date) });
    const diff = changes(current, afterFields);
    if (!diff.changed) return this.market(row.marketId);
    await this.write('markets', actor, { action: 'MARKET_EXCEPTION_UPDATED', entity: 'market_exception' }, async (tx) => {
      try {
        await tx.marketScheduleException.update({ where: { id }, data: { ...record, date: dateColumn(record.date) } });
      } catch (err) {
        if (isUniqueViolation(err)) throw conflict('MARKET_EXCEPTION_EXISTS');
        throw err;
      }
      return { result: id, entityId: id, diff: { marketId: row.marketId, before: diff.before, after: diff.after } };
    });
    return this.market(row.marketId);
  }

  async deleteException(id: string, actor: StaffActor): Promise<void> {
    const row = await this.prisma.marketScheduleException.findUnique({ where: { id } });
    if (!row) throw notFound();
    await this.write('markets', actor, { action: 'MARKET_EXCEPTION_DELETED', entity: 'market_exception' }, async (tx) => {
      await tx.marketScheduleException.delete({ where: { id } });
      return { result: undefined, entityId: id, diff: { marketId: row.marketId, before: toException(row) } };
    });
  }

  private async requireMarket(id: string): Promise<void> {
    const found = await this.prisma.market.findUnique({ where: { id }, select: { id: true } });
    if (!found) throw notFound();
  }

  // ─── announcements ──────────────────────────────────────────────────────────────────────

  private announcementView(row: Omit<AdminAnnouncementView, 'state'>): AdminAnnouncementView {
    const now = this.clock.now().getTime();
    const state: PublishState =
      row.publishStartAt.getTime() > now
        ? 'SCHEDULED'
        : row.publishEndAt && row.publishEndAt.getTime() <= now
          ? 'ENDED'
          : 'LIVE';
    return { ...row, type: row.type, state };
  }

  async listAnnouncements(q: { type?: AnnouncementTypeValue; page: number; pageSize: number }) {
    const where: Prisma.AnnouncementWhereInput = { deletedAt: null, ...(q.type ? { type: q.type } : {}) };
    const [rows, total] = await Promise.all([
      this.prisma.announcement.findMany({
        where,
        select: ANNOUNCEMENT_SELECT,
        orderBy: [{ publishStartAt: 'desc' }, { id: 'desc' }],
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
      this.prisma.announcement.count({ where }),
    ]);
    return { items: rows.map((r) => this.announcementView(r)), page: q.page, pageSize: q.pageSize, total };
  }

  async announcement(id: string): Promise<AdminAnnouncementView> {
    const row = await this.prisma.announcement.findFirst({ where: { id, deletedAt: null }, select: ANNOUNCEMENT_SELECT });
    if (!row) throw notFound();
    return this.announcementView(row);
  }

  async createAnnouncement(input: AnnouncementInput, actor: StaffActor): Promise<AdminAnnouncementView> {
    rules(() => checkPublishWindow(input.publishStartAt, input.publishEndAt));
    const targets = [...new Set(input.targetNeighborhoodIds)];
    await this.assertNeighborhoods(targets);
    const { requestPush, ...fields } = input;
    const data = {
      ...fields,
      title: fields.title.trim(),
      body: fields.body.trim(),
      targetNeighborhoodIds: targets,
      pushRequestedAt: requestPush ? this.clock.now() : null,
      createdById: actor.actorId,
    };
    const id = await this.write('announcements', actor, { action: 'ANNOUNCEMENT_CREATED', entity: 'announcement' }, async (tx) => {
      const saved = await tx.announcement.create({ data, select: { id: true } });
      return { result: saved.id, entityId: saved.id, diff: { after: { ...fields, targetNeighborhoodIds: targets, requestPush } } };
    });
    return this.announcement(id);
  }

  async updateAnnouncement(id: string, patch: Partial<AnnouncementInput>, actor: StaffActor): Promise<AdminAnnouncementView> {
    const before = await this.prisma.announcement.findFirst({ where: { id, deletedAt: null }, select: ANNOUNCEMENT_SELECT });
    if (!before) throw notFound();
    const start = patch.publishStartAt ?? before.publishStartAt;
    const end = patch.publishEndAt === undefined ? before.publishEndAt : patch.publishEndAt;
    rules(() => checkPublishWindow(start, end));
    const targets = patch.targetNeighborhoodIds ? [...new Set(patch.targetNeighborhoodIds)] : undefined;
    if (targets) await this.assertNeighborhoods(targets);

    const { requestPush, ...fields } = patch;
    const next: Record<string, unknown> = {
      ...fields,
      title: fields.title?.trim(),
      body: fields.body?.trim(),
      targetNeighborhoodIds: targets,
    };
    // A push that already went out cannot be taken back; one not yet sent can be withdrawn.
    if (requestPush === true && !before.pushRequestedAt) next.pushRequestedAt = this.clock.now();
    if (requestPush === false && before.pushRequestedAt) {
      if (before.pushSentAt) throw conflict('ANNOUNCEMENT_PUSH_SENT');
      next.pushRequestedAt = null;
    }
    const diff = changes(before, next);
    if (!diff.changed) return this.announcementView(before);
    await this.write('announcements', actor, { action: 'ANNOUNCEMENT_UPDATED', entity: 'announcement' }, async (tx) => {
      await tx.announcement.update({ where: { id }, data: diff.after });
      return { result: id, entityId: id, diff: { before: diff.before, after: diff.after } };
    });
    return this.announcement(id);
  }

  /** Soft delete: the row stays for the audit trail and old push links answer 404. */
  async deleteAnnouncement(id: string, actor: StaffActor): Promise<void> {
    const before = await this.prisma.announcement.findFirst({ where: { id, deletedAt: null }, select: ANNOUNCEMENT_SELECT });
    if (!before) throw notFound();
    await this.write('announcements', actor, { action: 'ANNOUNCEMENT_DELETED', entity: 'announcement' }, async (tx) => {
      await tx.announcement.update({ where: { id }, data: { deletedAt: this.clock.now() } });
      return { result: undefined, entityId: id, diff: { before: { title: before.title, type: before.type } } };
    });
  }

  // ─── emergency contacts ─────────────────────────────────────────────────────────────────

  listContacts(): Promise<AdminContactView[]> {
    return this.prisma.emergencyContact.findMany({ select: CONTACT_SELECT, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
  }

  async createContact(input: ContactInput, actor: StaffActor): Promise<AdminContactView> {
    const { sourceCheckedOn, ...rest } = input;
    const data = { ...rest, sortOrder: rest.sortOrder ?? 0, sourceCheckedAt: this.sourceCheckedAt(sourceCheckedOn) };
    return this.write('emergency-contacts', actor, { action: 'EMERGENCY_CONTACT_CREATED', entity: 'emergency_contact' }, async (tx) => {
      const saved = await tx.emergencyContact.create({ data, select: CONTACT_SELECT });
      return { result: saved, entityId: saved.id, diff: { after: data } };
    });
  }

  /** A changed number is a new fact: it must come with a fresh check date (CLAUDE.md §6.7 "tek tek kontrol"). */
  async updateContact(id: string, patch: Partial<ContactInput>, actor: StaffActor): Promise<AdminContactView> {
    const before = await this.prisma.emergencyContact.findUnique({ where: { id }, select: CONTACT_SELECT });
    if (!before) throw notFound();
    const { sourceCheckedOn, ...rest } = patch;
    if (rest.number !== undefined && rest.number !== before.number && sourceCheckedOn === undefined) {
      throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['sourceCheckedOn'] });
    }
    const next = { ...rest, ...(sourceCheckedOn !== undefined ? { sourceCheckedAt: this.sourceCheckedAt(sourceCheckedOn) } : {}) };
    const diff = changes(before, next);
    if (!diff.changed) return before;
    return this.write('emergency-contacts', actor, { action: 'EMERGENCY_CONTACT_UPDATED', entity: 'emergency_contact' }, async (tx) => {
      const saved = await tx.emergencyContact.update({ where: { id }, data: diff.after, select: CONTACT_SELECT });
      return { result: saved, entityId: id, diff: { before: diff.before, after: diff.after } };
    });
  }

  async deleteContact(id: string, actor: StaffActor): Promise<void> {
    const before = await this.prisma.emergencyContact.findUnique({ where: { id }, select: CONTACT_SELECT });
    if (!before) throw notFound();
    await this.write('emergency-contacts', actor, { action: 'EMERGENCY_CONTACT_DELETED', entity: 'emergency_contact' }, async (tx) => {
      await tx.emergencyContact.delete({ where: { id } });
      return { result: undefined, entityId: id, diff: { before } };
    });
  }

  // ─── neighborhoods / muhtars ────────────────────────────────────────────────────────────

  listNeighborhoods(): Promise<AdminNeighborhoodView[]> {
    return this.prisma.neighborhood.findMany({ select: NEIGHBORHOOD_SELECT, orderBy: { name: 'asc' } });
  }

  async createNeighborhood(input: NeighborhoodInput, actor: StaffActor): Promise<AdminNeighborhoodView> {
    rules(() => checkCoordinates(input.lat, input.lng));
    const { sourceCheckedOn, ...rest } = input;
    const data = { ...rest, name: rest.name.trim(), sourceCheckedAt: this.sourceCheckedAt(sourceCheckedOn) };
    return this.write('neighborhoods', actor, { action: 'NEIGHBORHOOD_CREATED', entity: 'neighborhood' }, async (tx) => {
      try {
        const saved = await tx.neighborhood.create({ data, select: NEIGHBORHOOD_SELECT });
        return { result: saved, entityId: saved.id, diff: { after: data } };
      } catch (err) {
        if (isUniqueViolation(err)) throw conflict('NEIGHBORHOOD_NAME_TAKEN');
        throw err;
      }
    });
  }

  /** Muhtar details are contact facts: changing them needs a fresh check date, like emergency numbers. */
  async updateNeighborhood(id: string, patch: Partial<NeighborhoodInput>, actor: StaffActor): Promise<AdminNeighborhoodView> {
    const before = await this.prisma.neighborhood.findUnique({ where: { id }, select: NEIGHBORHOOD_SELECT });
    if (!before) throw notFound();
    const { sourceCheckedOn, ...rest } = patch;
    const muhtarChanged = MUHTAR_FIELDS.some((f) => rest[f] !== undefined && rest[f] !== before[f]);
    if (muhtarChanged && sourceCheckedOn === undefined) {
      throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['sourceCheckedOn'] });
    }
    const next = {
      ...rest,
      name: rest.name?.trim(),
      ...(sourceCheckedOn !== undefined ? { sourceCheckedAt: this.sourceCheckedAt(sourceCheckedOn) } : {}),
    };
    rules(() => checkCoordinates(next.lat === undefined ? before.lat : next.lat, next.lng === undefined ? before.lng : next.lng));
    const diff = changes(before, next);
    if (!diff.changed) return before;
    return this.write('neighborhoods', actor, { action: 'NEIGHBORHOOD_UPDATED', entity: 'neighborhood' }, async (tx) => {
      try {
        const saved = await tx.neighborhood.update({ where: { id }, data: diff.after, select: NEIGHBORHOOD_SELECT });
        return { result: saved, entityId: id, diff: { before: diff.before, after: diff.after } };
      } catch (err) {
        if (isUniqueViolation(err)) throw conflict('NEIGHBORHOOD_NAME_TAKEN');
        throw err;
      }
    });
  }

  // ─── gallery ────────────────────────────────────────────────────────────────────────────

  private async galleryView(row: { fileKey: string } & Omit<AdminGalleryView, 'previewUrl'>): Promise<AdminGalleryView> {
    const { fileKey, ...rest } = row;
    const previewUrl = await this.storage.signedUrl(fileKey, PREVIEW_TTL_SECONDS).catch(() => null);
    return { ...rest, previewUrl };
  }

  async listGallery(): Promise<AdminGalleryView[]> {
    const rows = await this.prisma.galleryPhoto.findMany({
      select: GALLERY_SELECT,
      orderBy: [{ active: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return Promise.all(rows.map((r) => this.galleryView(r)));
  }

  /**
   * Upload: the bytes are validated and stripped of metadata (EXIF/GPS, camera serials) like
   * citizen photos (K-046); the photographer and license are mandatory (CLAUDE.md §7).
   */
  async addPhoto(file: Buffer | undefined, input: GalleryInput, actor: StaffActor): Promise<AdminGalleryView> {
    if (!file?.length) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['photo'] });
    rules(() => checkPhotoRights(input.license, input.licenseNote, input.sourceUrl));
    rules(() => checkCoordinates(input.lat, input.lng));
    let image;
    try {
      image = sanitizeImage(file);
    } catch (err) {
      if (err instanceof UnsupportedImageError) throw new ApiError('MEDIA_TYPE_UNSUPPORTED', HttpStatus.UNSUPPORTED_MEDIA_TYPE);
      throw err;
    }
    const fileKey = `gallery/${randomUUID()}.${image.ext}`;
    await this.storage.put(fileKey, image.data, image.mime);
    const data = { ...input, sortOrder: input.sortOrder ?? 0, title: input.title.trim(), photographer: input.photographer.trim(), fileKey };
    try {
      const saved = await this.write('gallery', actor, { action: 'GALLERY_PHOTO_ADDED', entity: 'gallery_photo' }, async (tx) => {
        const row = await tx.galleryPhoto.create({ data, select: GALLERY_SELECT });
        return { result: row, entityId: row.id, diff: { after: data } };
      });
      return this.galleryView(saved);
    } catch (err) {
      await this.storage.delete(fileKey).catch(() => undefined);
      throw err;
    }
  }

  async updatePhoto(id: string, patch: Partial<GalleryInput>, actor: StaffActor): Promise<AdminGalleryView> {
    const before = await this.prisma.galleryPhoto.findUnique({ where: { id }, select: GALLERY_SELECT });
    if (!before) throw notFound();
    const merged = { ...before, ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)) };
    rules(() => checkPhotoRights(merged.license, merged.licenseNote, merged.sourceUrl));
    rules(() => checkCoordinates(merged.lat, merged.lng));
    const diff = changes(before, { ...patch, title: patch.title?.trim(), photographer: patch.photographer?.trim() });
    if (!diff.changed) return this.galleryView(before);
    const saved = await this.write('gallery', actor, { action: 'GALLERY_PHOTO_UPDATED', entity: 'gallery_photo' }, async (tx) => {
      const row = await tx.galleryPhoto.update({ where: { id }, data: diff.after, select: GALLERY_SELECT });
      return { result: row, entityId: id, diff: { before: diff.before, after: diff.after } };
    });
    return this.galleryView(saved);
  }

  /** Removes the photo and its file (e.g. a withdrawn permission); the audit row keeps who/what/when. */
  async deletePhoto(id: string, actor: StaffActor): Promise<void> {
    const before = await this.prisma.galleryPhoto.findUnique({ where: { id }, select: GALLERY_SELECT });
    if (!before) throw notFound();
    await this.write('gallery', actor, { action: 'GALLERY_PHOTO_DELETED', entity: 'gallery_photo' }, async (tx) => {
      await tx.galleryPhoto.delete({ where: { id } });
      return { result: undefined, entityId: id, diff: { before } };
    });
    await this.storage.delete(before.fileKey).catch((err: unknown) => this.logger.warn(`gallery file not removed: ${String(err)}`));
  }
}

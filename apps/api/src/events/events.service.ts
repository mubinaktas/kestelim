import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { istanbulDayBounds } from '../common/istanbul-time';
import { redactValue } from '../common/redact';
import type { Prisma } from '../generated/prisma/client';
import type { EventCategory } from '../generated/prisma/enums';
import { PUSH_TR } from '../notifications/messages.tr';
import { UserNotifier } from '../notifications/user-notifier';
import { PrismaService } from '../prisma/prisma.service';
import {
  DEFAULT_EVENT_DURATION_MS,
  effectiveEnd,
  eventStatus,
  eventTimeErrors,
  eventToIcs,
  geoErrors,
  reminderAt,
  rescheduledReminderAt,
} from './event-rules';

const DAY = 86_400_000;

const EVENT_SELECT = {
  id: true,
  title: true,
  description: true,
  category: true,
  venueName: true,
  address: true,
  lat: true,
  lng: true,
  startsAt: true,
  endsAt: true,
  organizer: true,
  isFree: true,
  priceNote: true,
  contactPhone: true,
  externalUrl: true,
  imageUrl: true,
  source: true,
  publishedAt: true,
  cancelledAt: true,
  cancelReason: true,
  createdAt: true,
  updatedAt: true,
  neighborhood: { select: { id: true, name: true } },
} as const;

type EventRow = Prisma.EventGetPayload<{ select: typeof EVENT_SELECT }>;

export interface EventItem {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  venueName: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  neighborhood: { id: string; name: string } | null;
  startsAt: Date;
  endsAt: Date | null;
  organizer: string;
  isFree: boolean;
  priceNote: string | null;
  contactPhone: string | null;
  externalUrl: string | null;
  imageUrl: string | null;
  status: 'UPCOMING' | 'ONGOING' | 'ENDED' | 'CANCELLED';
  cancelReason: string | null;
}

export interface AdminEventItem extends EventItem {
  source: string;
  publishedAt: Date | null;
  cancelledAt: Date | null;
  pendingReminders: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventReminderItem {
  eventId: string;
  minutesBefore: number;
  remindAt: Date;
  sentAt: Date | null;
  event: EventItem;
}

export interface StaffActor {
  actorId: string;
  ip: string | null;
  userAgent: string | null;
}

/** Panel input after DTO validation; `undefined` = unchanged. */
export interface EventPatch {
  title?: string;
  description?: string;
  category?: EventCategory;
  venueName?: string;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  neighborhoodId?: string | null;
  startsAt?: string;
  endsAt?: string | null;
  organizer?: string;
  isFree?: boolean;
  priceNote?: string | null;
  contactPhone?: string | null;
  externalUrl?: string | null;
  imageUrl?: string | null;
  source?: string;
  published?: boolean;
}

const EDITABLE = [
  'title',
  'description',
  'category',
  'venueName',
  'address',
  'lat',
  'lng',
  'neighborhoodId',
  'startsAt',
  'endsAt',
  'organizer',
  'isFree',
  'priceNote',
  'contactPhone',
  'externalUrl',
  'imageUrl',
  'source',
] as const;
type Editable = (typeof EDITABLE)[number];
type EventValues = { [K in Editable]: unknown };

const trimOrNull = (v: string | null | undefined) => (v === undefined ? undefined : v === null ? null : v.trim() || null);
const comparable = (v: unknown) => (v instanceof Date ? v.toISOString() : v);

/** Not published, not deleted: the citizen-facing filter. */
const VISIBLE: Prisma.EventWhereInput = { deletedAt: null, publishedAt: { not: null } };

function notFound(): ApiError {
  return new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
}

function invalid(fields: string[]): ApiError {
  return new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields });
}

/** District events: public listing, "Hatırlat", panel management (CLAUDE.md §6.7, K-083). */
@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly notifier: UserNotifier,
  ) {}

  // ── Public ────────────────────────────────────────────────────────────────────────────────

  async list(q: {
    category?: EventCategory;
    from?: string;
    to?: string;
    neighborhoodId?: string;
    limit: number;
    offset: number;
  }): Promise<{ at: Date; total: number; items: EventItem[] }> {
    const at = this.clock.now();
    const from = q.from ? istanbulDayBounds(q.from)?.start : at;
    const to = q.to ? istanbulDayBounds(q.to)?.end : undefined;
    if (!from || (q.to && !to)) throw new ApiError('DATE_RANGE_INVALID', HttpStatus.BAD_REQUEST);
    if (to && (to <= from || to.getTime() - from.getTime() > 367 * DAY)) {
      throw new ApiError('DATE_RANGE_INVALID', HttpStatus.BAD_REQUEST);
    }
    // Still running at `from`: ended after it (events without an end last DEFAULT_EVENT_DURATION_MS).
    const where: Prisma.EventWhereInput = {
      ...VISIBLE,
      ...(q.category ? { category: q.category } : {}),
      ...(q.neighborhoodId ? { neighborhoodId: q.neighborhoodId } : {}),
      AND: [
        { OR: [{ endsAt: { gt: from } }, { endsAt: null, startsAt: { gt: new Date(from.getTime() - DEFAULT_EVENT_DURATION_MS) } }] },
        ...(to ? [{ startsAt: { lt: to } }] : []),
      ],
    };
    const [total, rows] = await Promise.all([
      this.prisma.event.count({ where }),
      this.prisma.event.findMany({
        where,
        select: EVENT_SELECT,
        orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
        skip: q.offset,
        take: q.limit,
      }),
    ]);
    return { at, total, items: rows.map((r) => this.toItem(r, at)) };
  }

  async one(id: string): Promise<EventItem> {
    const row = await this.prisma.event.findFirst({ where: { id, ...VISIBLE }, select: EVENT_SELECT });
    if (!row) throw notFound();
    return this.toItem(row, this.clock.now());
  }

  async ics(id: string): Promise<string> {
    const row = await this.prisma.event.findFirst({ where: { id, ...VISIBLE }, select: EVENT_SELECT });
    if (!row) throw notFound();
    return eventToIcs(row, this.clock.now());
  }

  // ── Citizen reminders ───────────────────────────────────────────────────────────────────

  async setReminder(userId: string, eventId: string, minutesBefore: number): Promise<EventReminderItem> {
    const now = this.clock.now();
    const event = await this.prisma.event.findFirst({ where: { id: eventId, ...VISIBLE }, select: EVENT_SELECT });
    if (!event) throw notFound();
    if (event.cancelledAt || event.startsAt <= now) throw new ApiError('EVENT_NOT_ACTIVE', HttpStatus.CONFLICT);
    const remindAt = reminderAt(event.startsAt, minutesBefore, now);
    if (!remindAt) throw new ApiError('EVENT_REMINDER_TOO_LATE', HttpStatus.CONFLICT);
    // Changing the lead time re-arms a reminder that was already sent.
    const saved = await this.prisma.eventReminder.upsert({
      where: { eventId_userId: { eventId, userId } },
      create: { eventId, userId, minutesBefore, remindAt },
      update: { minutesBefore, remindAt, sentAt: null },
    });
    return { eventId, minutesBefore: saved.minutesBefore, remindAt: saved.remindAt, sentAt: saved.sentAt, event: this.toItem(event, now) };
  }

  async removeReminder(userId: string, eventId: string): Promise<void> {
    await this.prisma.eventReminder.deleteMany({ where: { eventId, userId } });
  }

  /** The citizen's reminders for events that have not ended (cancelled ones stay so they see it). */
  async myReminders(userId: string): Promise<EventReminderItem[]> {
    const now = this.clock.now();
    const rows = await this.prisma.eventReminder.findMany({
      where: { userId, event: VISIBLE },
      select: { minutesBefore: true, remindAt: true, sentAt: true, event: { select: EVENT_SELECT } },
      orderBy: { event: { startsAt: 'asc' } },
    });
    return rows
      .filter((r) => effectiveEnd(r.event) > now)
      .map((r) => ({
        eventId: r.event.id,
        minutesBefore: r.minutesBefore,
        remindAt: r.remindAt,
        sentAt: r.sentAt,
        event: this.toItem(r.event, now),
      }));
  }

  // ── Panel ─────────────────────────────────────────────────────────────────────────────────

  async adminList(q: {
    q?: string;
    state?: 'DRAFT' | 'PUBLISHED' | 'CANCELLED' | 'ENDED';
    limit: number;
    offset: number;
  }): Promise<{ total: number; items: AdminEventItem[] }> {
    const now = this.clock.now();
    const ended: Prisma.EventWhereInput = {
      OR: [{ endsAt: { lte: now } }, { endsAt: null, startsAt: { lte: new Date(now.getTime() - DEFAULT_EVENT_DURATION_MS) } }],
    };
    const state: Record<string, Prisma.EventWhereInput> = {
      DRAFT: { publishedAt: null },
      PUBLISHED: { publishedAt: { not: null }, cancelledAt: null, NOT: ended },
      CANCELLED: { cancelledAt: { not: null } },
      ENDED: { cancelledAt: null, ...ended },
    };
    const text = q.q?.trim();
    const where: Prisma.EventWhereInput = {
      deletedAt: null,
      ...(q.state ? state[q.state] : {}),
      ...(text
        ? {
            AND: [
              {
                OR: [
                  { title: { contains: text, mode: 'insensitive' } },
                  { venueName: { contains: text, mode: 'insensitive' } },
                  { organizer: { contains: text, mode: 'insensitive' } },
                ],
              },
            ],
          }
        : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.event.count({ where }),
      this.prisma.event.findMany({
        where,
        select: { ...EVENT_SELECT, _count: { select: { reminders: { where: { sentAt: null } } } } },
        orderBy: [{ startsAt: 'desc' }, { id: 'asc' }],
        skip: q.offset,
        take: q.limit,
      }),
    ]);
    return { total, items: rows.map((r) => this.toAdminItem(r, r._count.reminders, now)) };
  }

  async adminOne(id: string): Promise<AdminEventItem> {
    return this.loadAdmin(this.prisma, id, this.clock.now());
  }

  async create(input: EventPatch, actor: StaffActor): Promise<AdminEventItem> {
    const now = this.clock.now();
    const values = this.normalize(input);
    await this.validate(values as EventValues, now, true);
    return this.prisma.$transaction(async (tx) => {
      const created = await tx.event.create({
        data: {
          ...(values as Prisma.EventUncheckedCreateInput),
          publishedAt: input.published ? now : null,
          createdById: actor.actorId,
        },
        select: { id: true },
      });
      const view = await this.loadAdmin(tx, created.id, now);
      await this.audit(tx, actor, 'EVENT_CREATED', created.id, { after: this.auditable(view) });
      return view;
    });
  }

  async update(id: string, patch: EventPatch, actor: StaffActor): Promise<AdminEventItem> {
    const now = this.clock.now();
    const result = await this.prisma.$transaction(async (tx) => {
      const current = await tx.event.findFirst({ where: { id, deletedAt: null } });
      if (!current) throw notFound();
      if (current.cancelledAt) throw new ApiError('EVENT_NOT_ACTIVE', HttpStatus.CONFLICT);
      if (patch.published === false && current.publishedAt) throw new ApiError('EVENT_PUBLISHED', HttpStatus.CONFLICT);

      const values = this.normalize(patch);
      const merged = { ...current, ...values } as unknown as EventValues;
      await this.validate(merged, now, false);

      const changed: Partial<Record<Editable, unknown>> = {};
      const before: Partial<Record<Editable, unknown>> = {};
      for (const key of EDITABLE) {
        if (!(key in values)) continue;
        const next = (values as Record<string, unknown>)[key];
        if (comparable(next) !== comparable(current[key])) {
          changed[key] = next;
          before[key] = current[key];
        }
      }
      const publish = patch.published === true && !current.publishedAt;
      if (!Object.keys(changed).length && !publish) return { view: await this.loadAdmin(tx, id, now), notify: [] as string[] };

      await tx.event.update({
        where: { id },
        data: { ...(changed as Prisma.EventUncheckedUpdateInput), ...(publish ? { publishedAt: now } : {}) },
      });

      // A citizen who asked to be reminded must not go to the old time or place.
      const moved = 'startsAt' in changed || 'venueName' in changed || 'address' in changed;
      let notify: string[] = [];
      if (moved && current.publishedAt) {
        const reminders = await tx.eventReminder.findMany({ where: { eventId: id }, select: { id: true, userId: true, minutesBefore: true, sentAt: true } });
        const startsAt = (changed.startsAt as Date | undefined) ?? current.startsAt;
        for (const r of reminders) {
          if (r.sentAt && !('startsAt' in changed)) continue;
          const at = rescheduledReminderAt(startsAt, r.minutesBefore, now);
          if (at) await tx.eventReminder.update({ where: { id: r.id }, data: { remindAt: at, sentAt: null } });
        }
        notify = reminders.map((r) => r.userId);
      }
      await this.audit(tx, actor, publish && !Object.keys(changed).length ? 'EVENT_PUBLISHED' : 'EVENT_UPDATED', id, {
        before,
        after: changed,
        ...(publish ? { published: true } : {}),
      });
      return { view: await this.loadAdmin(tx, id, now), notify };
    });
    if (result.notify.length && result.view.status !== 'ENDED') {
      await this.notifier.notify(
        result.notify,
        { ...PUSH_TR.eventRescheduled(result.view.title, result.view.startsAt, result.view.venueName), data: { type: 'event', id } },
        null,
      );
    }
    return result.view;
  }

  async cancel(id: string, reason: string, actor: StaffActor): Promise<AdminEventItem> {
    const now = this.clock.now();
    const result = await this.prisma.$transaction(async (tx) => {
      const current = await tx.event.findFirst({ where: { id, deletedAt: null } });
      if (!current) throw notFound();
      if (current.cancelledAt || effectiveEnd(current) <= now) throw new ApiError('EVENT_NOT_ACTIVE', HttpStatus.CONFLICT);
      const text = reason.trim();
      await tx.event.update({ where: { id }, data: { cancelledAt: now, cancelReason: text } });
      // Reminders will never fire for a cancelled event; their owners get the cancellation instead.
      const reminders = await tx.eventReminder.findMany({ where: { eventId: id }, select: { userId: true } });
      await tx.eventReminder.updateMany({ where: { eventId: id, sentAt: null }, data: { sentAt: now } });
      await this.audit(tx, actor, 'EVENT_CANCELLED', id, { reason: text, wasPublished: current.publishedAt !== null });
      return {
        view: await this.loadAdmin(tx, id, now),
        notify: current.publishedAt && current.startsAt > now ? reminders.map((r) => r.userId) : [],
      };
    });
    if (result.notify.length) {
      await this.notifier.notify(
        result.notify,
        { ...PUSH_TR.eventCancelled(result.view.title, result.view.startsAt, reason.trim()), data: { type: 'event', id } },
        null,
      );
    }
    return result.view;
  }

  /** Drafts (mistakes) may be deleted; a published event is cancelled instead (CLAUDE.md §9). */
  async remove(id: string, actor: StaffActor): Promise<void> {
    const now = this.clock.now();
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.event.findFirst({ where: { id, deletedAt: null } });
      if (!current) throw notFound();
      const stillVisible = current.publishedAt && !current.cancelledAt && effectiveEnd(current) > now;
      if (stillVisible) throw new ApiError('EVENT_PUBLISHED', HttpStatus.CONFLICT);
      await tx.event.update({ where: { id }, data: { deletedAt: now } });
      await this.audit(tx, actor, 'EVENT_DELETED', id, { title: current.title });
    });
  }

  // ── helpers ───────────────────────────────────────────────────────────────────────────────

  private normalize(p: EventPatch): Partial<Record<Editable, unknown>> {
    const out: Partial<Record<Editable, unknown>> = {};
    const set = (k: Editable, v: unknown) => {
      if (v !== undefined) out[k] = v;
    };
    set('title', p.title?.trim());
    set('description', p.description?.trim());
    set('category', p.category);
    set('venueName', p.venueName?.trim());
    set('address', trimOrNull(p.address));
    set('lat', p.lat);
    set('lng', p.lng);
    set('neighborhoodId', p.neighborhoodId);
    set('startsAt', p.startsAt === undefined ? undefined : new Date(p.startsAt));
    set('endsAt', p.endsAt === undefined ? undefined : p.endsAt === null ? null : new Date(p.endsAt));
    set('organizer', p.organizer?.trim());
    set('isFree', p.isFree);
    set('priceNote', trimOrNull(p.priceNote));
    set('contactPhone', trimOrNull(p.contactPhone));
    set('externalUrl', trimOrNull(p.externalUrl));
    set('imageUrl', trimOrNull(p.imageUrl));
    set('source', p.source?.trim());
    return out;
  }

  private async validate(v: EventValues, now: Date, isNew: boolean): Promise<void> {
    const errors = [
      ...eventTimeErrors({ startsAt: v.startsAt as Date, endsAt: (v.endsAt as Date | null) ?? null }, now, { isNew }),
      ...geoErrors((v.lat as number | null) ?? null, (v.lng as number | null) ?? null),
    ];
    // A paid event must say what it costs.
    if (v.isFree === false && !v.priceNote) errors.push('priceNote');
    if (errors.length) throw invalid([...new Set(errors)]);
    if (v.neighborhoodId) {
      const exists = await this.prisma.neighborhood.count({ where: { id: v.neighborhoodId as string } });
      if (!exists) throw invalid(['neighborhoodId']);
    }
  }

  private async loadAdmin(db: Prisma.TransactionClient | PrismaService, id: string, now: Date): Promise<AdminEventItem> {
    const row = await db.event.findFirst({
      where: { id, deletedAt: null },
      select: { ...EVENT_SELECT, _count: { select: { reminders: { where: { sentAt: null } } } } },
    });
    if (!row) throw notFound();
    return this.toAdminItem(row, row._count.reminders, now);
  }

  private async audit(tx: Prisma.TransactionClient, actor: StaffActor, action: string, entityId: string, diff: unknown): Promise<void> {
    await tx.auditLog.create({
      data: {
        actorId: actor.actorId,
        action,
        entity: 'event',
        entityId,
        diff: redactValue(diff) as Prisma.InputJsonValue,
        ip: actor.ip,
        userAgent: actor.userAgent ? actor.userAgent.slice(0, 512) : null,
      },
    });
  }

  private auditable(v: AdminEventItem): Record<string, unknown> {
    const rest: Record<string, unknown> = { ...v };
    for (const k of ['pendingReminders', 'createdAt', 'updatedAt', 'status']) delete rest[k];
    return rest;
  }

  private toItem(r: EventRow, now: Date): EventItem {
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      category: r.category,
      venueName: r.venueName,
      address: r.address,
      lat: r.lat,
      lng: r.lng,
      neighborhood: r.neighborhood,
      startsAt: r.startsAt,
      endsAt: r.endsAt,
      organizer: r.organizer,
      isFree: r.isFree,
      priceNote: r.priceNote,
      contactPhone: r.contactPhone,
      externalUrl: r.externalUrl,
      imageUrl: r.imageUrl,
      status: eventStatus(r, now),
      cancelReason: r.cancelReason,
    };
  }

  private toAdminItem(r: EventRow, pendingReminders: number, now: Date): AdminEventItem {
    return {
      ...this.toItem(r, now),
      source: r.source,
      publishedAt: r.publishedAt,
      cancelledAt: r.cancelledAt,
      pendingReminders,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }
}

import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { Prisma, PushCampaign } from '../../generated/prisma/client';
import { parseNotificationSettings } from '../../account/notification-settings';
import type { Principal } from '../../authz/principal';
import { ApiError } from '../../common/api-error';
import { Clock } from '../../common/clock';
import { PrismaService } from '../../prisma/prisma.service';
import { PushMessage, PushSender } from '../push-sender';
import {
  AUDIENCE_PAGE_USERS,
  campaignUnitFilter,
  canSend,
  CATEGORY_TOPIC,
  CampaignTarget,
  MAX_ATTEMPTS,
  MAX_SCHEDULE_AHEAD_MS,
  PUSH_BATCH_TOKENS,
  STALE_HEARTBEAT_MS,
  validateTarget,
} from './campaign-rules';
import type { CampaignTargetDto, CreateCampaignDto, ListCampaignsQueryDto } from './campaign.dto';

export const CAMPAIGN_KICK_ON_CREATE = Symbol('CAMPAIGN_KICK_ON_CREATE');

export interface AudienceStats {
  usersTargeted: number;
  usersOptedOut: number;
  usersNoDevice: number;
  devicesTargeted: number;
}

interface AudiencePage extends AudienceStats {
  lastUserId: string;
  tokens: string[];
}

type TargetRow = Pick<PushCampaign, 'category' | 'audience' | 'neighborhoodIds' | 'userIds' | 'unitId' | 'windowFrom' | 'windowTo'>;

/**
 * Notification centre (CLAUDE.md §8.1, docs/KARARLAR.md K-036): targeted pushes from the panel,
 * sent by a job in pages of 500 users / 500 tokens, honouring each user's settings (K-029).
 * A campaign is claimed with FOR UPDATE SKIP LOCKED and keeps a heartbeat + cursor, so several
 * API replicas can run the job and a crashed run is resumed where it stopped.
 */
@Injectable()
export class PushCampaignService {
  private readonly logger = new Logger(PushCampaignService.name);
  private running: Promise<number> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushSender,
    private readonly clock: Clock,
    @Inject(CAMPAIGN_KICK_ON_CREATE) private readonly kickOnCreate: boolean,
  ) {}

  // ───────────── panel ─────────────

  async preview(p: Principal, dto: CampaignTargetDto): Promise<AudienceStats> {
    const target = await this.checkTarget(p, dto);
    const total: AudienceStats = { usersTargeted: 0, usersOptedOut: 0, usersNoDevice: 0, devicesTargeted: 0 };
    let after: string | null = null;
    for (;;) {
      const page = await this.loadPage(target, after);
      if (!page) return total;
      addStats(total, page);
      after = page.lastUserId;
    }
  }

  async create(p: Principal, dto: CreateCampaignDto) {
    const target = await this.checkTarget(p, dto);
    const now = this.clock.now();
    const scheduledAt = dto.scheduledAt ? new Date(dto.scheduledAt) : now;
    if (scheduledAt.getTime() < now.getTime() - 60_000 || scheduledAt.getTime() > now.getTime() + MAX_SCHEDULE_AHEAD_MS) {
      throw new ApiError('PUSH_SCHEDULE_INVALID', HttpStatus.UNPROCESSABLE_ENTITY);
    }
    if (dto.linkId && !dto.linkType) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST);
    const row = await this.prisma.pushCampaign.create({
      data: {
        title: dto.title.trim(),
        body: dto.body.trim(),
        category: target.category,
        audience: target.audience,
        neighborhoodIds: target.neighborhoodIds,
        userIds: target.userIds,
        unitId: target.unitId,
        windowFrom: target.windowFrom,
        windowTo: target.windowTo,
        linkType: dto.linkType ?? null,
        linkId: dto.linkId ?? null,
        scheduledAt,
        createdById: p.userId,
      },
    });
    if (this.kickOnCreate && scheduledAt <= now) void this.runDue();
    return toView(row);
  }

  async list(p: Principal, q: ListCampaignsQueryDto) {
    const page = q.page ?? 1;
    const pageSize = q.pageSize ?? 20;
    const units = campaignUnitFilter(p);
    const where: Prisma.PushCampaignWhereInput = {
      ...(q.status ? { status: q.status } : {}),
      ...(units === null ? {} : { unitId: { in: [...units] } }),
    };
    const [total, rows] = await Promise.all([
      this.prisma.pushCampaign.count({ where }),
      this.prisma.pushCampaign.findMany({ where, orderBy: { scheduledAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
    ]);
    return { total, page, pageSize, items: rows.map(toView) };
  }

  async get(p: Principal, id: string) {
    return toView(await this.findVisible(p, id));
  }

  async cancel(p: Principal, id: string) {
    const row = await this.findVisible(p, id);
    if (!canSend(p, targetOf(row))) throw new ApiError('FORBIDDEN', HttpStatus.FORBIDDEN);
    const now = this.clock.now();
    // A SENDING campaign stops before its next page (the page update requires status SENDING).
    const { count } = await this.prisma.pushCampaign.updateMany({
      where: { id, status: { in: ['SCHEDULED', 'SENDING'] } },
      data: { status: 'CANCELLED', cancelledAt: now, cancelledById: p.userId, finishedAt: now },
    });
    if (!count) throw new ApiError('PUSH_CAMPAIGN_NOT_CANCELLABLE', HttpStatus.CONFLICT);
    return toView(await this.prisma.pushCampaign.findUniqueOrThrow({ where: { id } }));
  }

  // ───────────── job ─────────────

  /** Sends every due campaign; returns how many finished. Concurrent calls in one process share a run. */
  runDue(): Promise<number> {
    if (!this.running) {
      this.running = this.drain().finally(() => {
        this.running = null;
      });
    }
    return this.running;
  }

  private async drain(): Promise<number> {
    let finished = 0;
    for (;;) {
      const claimed = await this.claim();
      if (!claimed) return finished;
      if (claimed.attempts > MAX_ATTEMPTS) {
        await this.prisma.pushCampaign.updateMany({
          where: { id: claimed.id, status: 'SENDING' },
          data: { status: 'FAILED', finishedAt: this.clock.now() },
        });
        this.logger.error(`Push campaign ${claimed.id} failed after ${MAX_ATTEMPTS} attempts`);
        continue;
      }
      try {
        if (await this.send(claimed.id)) finished += 1;
      } catch (err) {
        // Left SENDING: another run takes it over once the heartbeat is stale (and counts the attempt).
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.error(`Push campaign ${claimed.id} interrupted: ${msg}`);
        await this.prisma.pushCampaign
          .update({ where: { id: claimed.id }, data: { lastError: msg.slice(0, 500) } })
          .catch(() => undefined);
      }
    }
  }

  private async claim(): Promise<{ id: string; attempts: number } | null> {
    const now = this.clock.now();
    const stale = new Date(now.getTime() - STALE_HEARTBEAT_MS);
    const rows = await this.prisma.$queryRaw<{ id: string; attempts: number }[]>`
      UPDATE push_campaigns
         SET status = 'SENDING', started_at = COALESCE(started_at, ${now}), heartbeat_at = ${now},
             attempts = attempts + 1, updated_at = ${now}
       WHERE id = (
         SELECT id FROM push_campaigns
          WHERE (status = 'SCHEDULED' AND scheduled_at <= ${now})
             OR (status = 'SENDING' AND heartbeat_at < ${stale})
          ORDER BY scheduled_at
          LIMIT 1
          FOR UPDATE SKIP LOCKED)
      RETURNING id::text AS id, attempts`;
    return rows[0] ?? null;
  }

  /** Walks the audience from the stored cursor; returns false if the campaign was cancelled meanwhile. */
  private async send(id: string): Promise<boolean> {
    const c = await this.prisma.pushCampaign.findUniqueOrThrow({ where: { id } });
    const message: PushMessage = {
      title: c.title,
      body: c.body,
      data: {
        type: 'campaign',
        campaignId: c.id,
        category: c.category,
        ...(c.linkType ? { link: c.linkType } : {}),
        ...(c.linkId ? { linkId: c.linkId } : {}),
      },
    };
    let after = c.cursor;
    for (;;) {
      const page = await this.loadPage(c, after);
      if (!page) break;
      let sent = 0;
      const invalid: string[] = [];
      for (let i = 0; i < page.tokens.length; i += PUSH_BATCH_TOKENS) {
        const r = await this.push.send(page.tokens.slice(i, i + PUSH_BATCH_TOKENS), message);
        sent += r.sent;
        invalid.push(...r.invalidTokens);
      }
      if (invalid.length) {
        await this.prisma.device.updateMany({ where: { fcmToken: { in: invalid } }, data: { fcmToken: null } });
      }
      const { count } = await this.prisma.pushCampaign.updateMany({
        where: { id, status: 'SENDING' },
        data: {
          cursor: page.lastUserId,
          heartbeatAt: this.clock.now(),
          batches: { increment: 1 },
          usersTargeted: { increment: page.usersTargeted },
          usersOptedOut: { increment: page.usersOptedOut },
          usersNoDevice: { increment: page.usersNoDevice },
          devicesTargeted: { increment: page.devicesTargeted },
          sent: { increment: sent },
          invalidTokens: { increment: invalid.length },
        },
      });
      if (!count) return false;
      after = page.lastUserId;
    }
    const { count } = await this.prisma.pushCampaign.updateMany({
      where: { id, status: 'SENDING' },
      data: { status: 'SENT', finishedAt: this.clock.now(), heartbeatAt: null, lastError: null },
    });
    return count > 0;
  }

  // ───────────── audience ─────────────

  private async loadPage(t: TargetRow | CampaignTarget, after: string | null): Promise<AudiencePage | null> {
    const users = await this.prisma.user.findMany({
      where: { AND: [audienceWhere(t), after ? { id: { gt: after } } : {}] },
      orderBy: { id: 'asc' },
      take: AUDIENCE_PAGE_USERS,
      select: { id: true, notifPrefs: true, devices: { where: { fcmToken: { not: null } }, select: { fcmToken: true } } },
    });
    if (!users.length) return null;
    const topic = CATEGORY_TOPIC[t.category];
    const page: AudiencePage = {
      lastUserId: users[users.length - 1].id,
      tokens: [],
      usersTargeted: users.length,
      usersOptedOut: 0,
      usersNoDevice: 0,
      devicesTargeted: 0,
    };
    for (const u of users) {
      if (topic && !parseNotificationSettings(u.notifPrefs)[topic]) {
        page.usersOptedOut += 1;
        continue;
      }
      if (!u.devices.length) {
        page.usersNoDevice += 1;
        continue;
      }
      for (const d of u.devices) page.tokens.push(d.fcmToken as string);
    }
    page.devicesTargeted = page.tokens.length;
    return page;
  }

  private async checkTarget(p: Principal, dto: CampaignTargetDto): Promise<Required<Pick<CampaignTarget, 'category' | 'audience' | 'neighborhoodIds' | 'userIds'>> & CampaignTarget> {
    const target = {
      category: dto.category,
      audience: dto.audience,
      neighborhoodIds: [...new Set(dto.neighborhoodIds ?? [])],
      userIds: [...new Set(dto.userIds ?? [])],
      unitId: dto.unitId,
      windowFrom: dto.windowFrom ? new Date(dto.windowFrom) : undefined,
      windowTo: dto.windowTo ? new Date(dto.windowTo) : undefined,
    };
    const invalid = validateTarget(target);
    if (invalid) throw new ApiError(invalid, HttpStatus.UNPROCESSABLE_ENTITY);
    if (!canSend(p, target)) throw new ApiError('FORBIDDEN', HttpStatus.FORBIDDEN);
    if (target.neighborhoodIds.length) {
      const found = await this.prisma.neighborhood.count({ where: { id: { in: target.neighborhoodIds } } });
      if (found !== target.neighborhoodIds.length) throw new ApiError('PUSH_AUDIENCE_INVALID', HttpStatus.UNPROCESSABLE_ENTITY);
    }
    if (target.unitId && !(await this.prisma.unit.findUnique({ where: { id: target.unitId }, select: { id: true } }))) {
      throw new ApiError('PUSH_AUDIENCE_INVALID', HttpStatus.UNPROCESSABLE_ENTITY);
    }
    return target;
  }

  private async findVisible(p: Principal, id: string): Promise<PushCampaign> {
    const row = await this.prisma.pushCampaign.findUnique({ where: { id } });
    const units = campaignUnitFilter(p);
    if (!row || (units !== null && (!row.unitId || !units.includes(row.unitId)))) {
      throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    }
    return row;
  }
}

/** Active, not deleted citizens matching the campaign audience. Staff accounts never receive campaigns. */
function audienceWhere(t: TargetRow | CampaignTarget): Prisma.UserWhereInput {
  const base: Prisma.UserWhereInput = { role: 'CITIZEN', status: 'ACTIVE', deletedAt: null };
  switch (t.audience) {
    case 'ALL':
      return base;
    case 'NEIGHBORHOODS':
      return { ...base, neighborhoodId: { in: t.neighborhoodIds ?? [] } };
    case 'USERS':
      return { ...base, id: { in: t.userIds ?? [] } };
    case 'UNIT_APPOINTMENTS':
      return {
        ...base,
        appointments: {
          some: {
            unitId: t.unitId ?? undefined,
            status: 'BOOKED',
            slot: { startsAt: { gte: t.windowFrom ?? undefined, lt: t.windowTo ?? undefined } },
          },
        },
      };
  }
}

function targetOf(row: PushCampaign): CampaignTarget {
  return {
    category: row.category,
    audience: row.audience,
    neighborhoodIds: row.neighborhoodIds,
    userIds: row.userIds,
    unitId: row.unitId ?? undefined,
    windowFrom: row.windowFrom ?? undefined,
    windowTo: row.windowTo ?? undefined,
  };
}

function addStats(total: AudienceStats, page: AudienceStats): void {
  total.usersTargeted += page.usersTargeted;
  total.usersOptedOut += page.usersOptedOut;
  total.usersNoDevice += page.usersNoDevice;
  total.devicesTargeted += page.devicesTargeted;
}

/** Panel view: hand-picked user ids are not echoed back, only their count. */
function toView(c: PushCampaign) {
  return {
    id: c.id,
    title: c.title,
    body: c.body,
    category: c.category,
    audience: c.audience,
    neighborhoodIds: c.neighborhoodIds,
    userCount: c.userIds.length,
    unitId: c.unitId,
    windowFrom: c.windowFrom,
    windowTo: c.windowTo,
    linkType: c.linkType,
    linkId: c.linkId,
    status: c.status,
    scheduledAt: c.scheduledAt,
    startedAt: c.startedAt,
    finishedAt: c.finishedAt,
    cancelledAt: c.cancelledAt,
    createdById: c.createdById,
    createdAt: c.createdAt,
    report: {
      usersTargeted: c.usersTargeted,
      usersOptedOut: c.usersOptedOut,
      usersNoDevice: c.usersNoDevice,
      devicesTargeted: c.devicesTargeted,
      sent: c.sent,
      invalidTokens: c.invalidTokens,
      batches: c.batches,
      attempts: c.attempts,
      lastError: c.lastError,
    },
  };
}

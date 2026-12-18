import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { istanbulDate } from '../common/istanbul-time';
import { auditInTx, StaffActor } from '../common/tx-audit';
import { CommunityMediaService, CommunityMediaView } from '../community-media/community-media.service';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  contactPhone,
  eventDateValid,
  expiryFrom,
  holdReasons,
  MAX_OPEN_POSTS_PER_USER,
  MAX_PHOTOS_PER_POST,
  MAX_REPORTS_PER_DAY,
  REPORTED,
  REPORT_REASONS,
  REPORTS_TO_HOLD,
} from './lost-found-rules';

type PostRow = Prisma.LostFoundPostGetPayload<object>;

export interface PostInput {
  kind: 'LOST' | 'FOUND';
  category: PostRow['category'];
  title: string;
  description: string;
  eventDate: string;
  neighborhoodId?: string;
  placeText?: string;
  contactPhone?: string;
}

export interface Summary {
  id: string;
  kind: PostRow['kind'];
  category: PostRow['category'];
  title: string;
  placeText: string | null;
  neighborhoodId: string | null;
  neighborhoodName: string | null;
  eventDate: string;
  publishedAt: Date | null;
  hasContact: boolean;
  cover: CommunityMediaView | null;
}
export interface Detail extends Summary {
  description: string;
  status: PostRow['status'];
  closeReason: PostRow['closeReason'];
  photos: CommunityMediaView[];
}
export interface MyPost extends Detail {
  contactPhone: string | null;
  moderationReasons: string[];
  rejectionReason: string | null;
  expiresAt: Date;
  createdAt: Date;
}
export interface ReportView {
  reason: string;
  note: string | null;
  createdAt: Date;
  reviewedAt: Date | null;
}
export interface AdminPost extends MyPost {
  userId: string | null;
  openReportCount: number;
  reports: ReportView[];
}
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

const OPEN: PostRow['status'][] = ['PENDING_REVIEW', 'PUBLISHED'];
const dateOnly = (d: Date): string => d.toISOString().slice(0, 10);

/** Lost & found board (CLAUDE.md §6.7; docs/KARARLAR.md K-088). */
@Injectable()
export class LostFoundService {
  private readonly logger = new Logger(LostFoundService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly media: CommunityMediaService,
  ) {}

  // ── Public ────────────────────────────────────────────────────────────────────────────────

  async list(q: { kind?: PostRow['kind']; category?: PostRow['category']; neighborhoodId?: string; page?: number; limit?: number }): Promise<Page<Summary>> {
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const where: Prisma.LostFoundPostWhereInput = {
      deletedAt: null,
      status: 'PUBLISHED',
      expiresAt: { gt: this.clock.now() },
      ...(q.kind ? { kind: q.kind } : {}),
      ...(q.category ? { category: q.category } : {}),
      ...(q.neighborhoodId ? { neighborhoodId: q.neighborhoodId } : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.lostFoundPost.count({ where }),
      this.prisma.lostFoundPost.findMany({ where, orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * limit, take: limit }),
    ]);
    return { items: await this.summaries(rows), total, page, limit };
  }

  /** Published posts, and posts that ended well (so a shared link still tells the story). */
  async detail(id: string): Promise<Detail> {
    const row = await this.prisma.lostFoundPost.findFirst({
      where: {
        id,
        deletedAt: null,
        OR: [{ status: 'PUBLISHED', expiresAt: { gt: this.clock.now() } }, { status: 'CLOSED', closeReason: 'RESOLVED' }],
      },
    });
    if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return this.detailOf(row);
  }

  /** The number is never in public lists or detail; only signed-in citizens get it, one post at a time. */
  async contact(id: string): Promise<{ phone: string }> {
    const row = await this.prisma.lostFoundPost.findFirst({
      where: { id, deletedAt: null, status: 'PUBLISHED', expiresAt: { gt: this.clock.now() }, contactPhone: { not: null } },
      select: { contactPhone: true },
    });
    if (!row?.contactPhone) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return { phone: row.contactPhone };
  }

  // ── Citizen ───────────────────────────────────────────────────────────────────────────────

  /** Same Idempotency-Key from the same account returns the first post (created = false). */
  async create(
    userId: string,
    input: PostInput,
    idempotencyKey: string,
    files: { buffer: Buffer }[] | undefined,
  ): Promise<{ post: MyPost; created: boolean }> {
    const existing = await this.prisma.lostFoundPost.findUnique({ where: { userId_idempotencyKey: { userId, idempotencyKey } } });
    if (existing) return { post: await this.myOf(existing), created: false };

    const now = this.clock.now();
    if (!eventDateValid(input.eventDate, istanbulDate(now))) throw new ApiError('LOST_FOUND_DATE_INVALID', HttpStatus.BAD_REQUEST);
    const phone = contactPhone(input.contactPhone);
    if (phone === 'INVALID') throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['contactPhone'] });
    if (input.neighborhoodId && !(await this.prisma.neighborhood.findUnique({ where: { id: input.neighborhoodId }, select: { id: true } }))) {
      throw new ApiError('NEIGHBORHOOD_NOT_FOUND', HttpStatus.BAD_REQUEST);
    }
    const images = this.media.prepare(files, MAX_PHOTOS_PER_POST); // validates before anything is written
    const open = await this.prisma.lostFoundPost.count({ where: { userId, deletedAt: null, status: { in: OPEN } } });
    if (open >= MAX_OPEN_POSTS_PER_USER) throw new ApiError('LOST_FOUND_LIMIT', HttpStatus.CONFLICT);

    const reasons = holdReasons(input.title, input.description, input.placeText);
    const held = reasons.length > 0;
    let row: PostRow;
    try {
      row = await this.prisma.lostFoundPost.create({
        data: {
          userId,
          kind: input.kind,
          category: input.category,
          title: input.title.trim(),
          description: input.description.trim(),
          neighborhoodId: input.neighborhoodId ?? null,
          placeText: input.placeText?.trim() || null,
          eventDate: new Date(`${input.eventDate}T00:00:00Z`),
          contactPhone: phone.phone,
          status: held ? 'PENDING_REVIEW' : 'PUBLISHED',
          moderationReasons: reasons,
          publishedAt: held ? null : now,
          expiresAt: expiryFrom(now),
          idempotencyKey,
        },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const again = await this.prisma.lostFoundPost.findUniqueOrThrow({ where: { userId_idempotencyKey: { userId, idempotencyKey } } });
        return { post: await this.myOf(again), created: false };
      }
      throw err;
    }
    try {
      await this.media.attach({ lostFoundPostId: row.id }, images, userId);
    } catch (err) {
      // Storage down: the post stands without photos; the app tells the person (K-088).
      this.logger.warn(`photos failed for post=${row.id}: ${String(err)}`);
    }
    return { post: await this.myOf(row), created: true };
  }

  async mine(userId: string): Promise<MyPost[]> {
    const rows = await this.prisma.lostFoundPost.findMany({ where: { userId, deletedAt: null }, orderBy: { createdAt: 'desc' }, take: 100 });
    return Promise.all(rows.map((r) => this.myOf(r)));
  }

  /** Someone else's post answers 404, never 403 (no probing of ids). */
  async close(userId: string, id: string, reason: 'RESOLVED' | 'WITHDRAWN'): Promise<MyPost> {
    const row = await this.prisma.lostFoundPost.findFirst({ where: { id, userId, deletedAt: null } });
    if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    if (row.status === 'CLOSED' || row.status === 'REJECTED') throw new ApiError('LOST_FOUND_CLOSED', HttpStatus.CONFLICT);
    const now = this.clock.now();
    const updated = await this.prisma.lostFoundPost.update({
      where: { id },
      data: { status: 'CLOSED', closeReason: reason, closedAt: now, contactPhone: null },
    });
    await this.media.purge({ lostFoundPostId: id });
    return this.myOf(updated);
  }

  /**
   * "Bildir" (K-126): one report per citizen and post, counted once. The REPORTS_TO_HOLD-th distinct
   * report takes a published post off the board (PENDING_REVIEW + REPORTED) until a moderator decides.
   * The reporter learns nothing about other reports or the outcome; closed posts answer 404.
   */
  async report(userId: string, id: string, reason: (typeof REPORT_REASONS)[number], note: string | undefined): Promise<{ received: true }> {
    const now = this.clock.now();
    const held = await this.prisma.$transaction(async (tx) => {
      // Open posts only. A post already held for review still takes reports (someone who loaded it a moment ago
      // gets the same answer), they just cannot hold it twice.
      const post = await tx.lostFoundPost.findFirst({ where: { id, deletedAt: null, status: { in: OPEN } }, select: { userId: true } });
      if (!post) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      if (post.userId === userId) throw new ApiError('LOST_FOUND_OWN_POST', HttpStatus.CONFLICT);
      const already = await tx.lostFoundReport.findFirst({ where: { postId: id, userId }, select: { id: true } });
      if (already) return false; // repeat: same answer, not counted twice
      const recent = await tx.lostFoundReport.count({ where: { userId, createdAt: { gt: new Date(now.getTime() - 86_400_000) } } });
      if (recent >= MAX_REPORTS_PER_DAY) throw new ApiError('LOST_FOUND_REPORT_LIMIT', HttpStatus.TOO_MANY_REQUESTS);
      const inserted = await tx.lostFoundReport.createMany({
        data: [{ postId: id, userId, reason, note: note?.trim() || null, createdAt: now }],
        skipDuplicates: true, // a concurrent double tap lands on UNIQUE(post_id, user_id)
      });
      if (inserted.count === 0) return false;
      const { openReportCount } = await tx.lostFoundPost.update({
        where: { id },
        data: { openReportCount: { increment: 1 } },
        select: { openReportCount: true },
      });
      if (openReportCount < REPORTS_TO_HOLD) return false;
      // Atomic on the row: concurrent reports past the threshold hold the post once.
      const moved = await tx.$executeRaw`
        UPDATE lost_found_posts
           SET status = 'PENDING_REVIEW',
               moderation_reasons = CASE WHEN ${REPORTED} = ANY(moderation_reasons) THEN moderation_reasons
                                         ELSE array_append(moderation_reasons, ${REPORTED}) END,
               updated_at = ${now}
         WHERE id = ${id}::uuid AND status = 'PUBLISHED' AND deleted_at IS NULL`;
      return moved === 1;
    });
    if (held) this.logger.log(`Lost & found post held after ${REPORTS_TO_HOLD} reports post=${id}`);
    return { received: true };
  }

  // ── Staff (moderation queue) ──────────────────────────────────────────────────────────────

  async adminList(q: {
    status?: PostRow['status'];
    kind?: PostRow['kind'];
    category?: PostRow['category'];
    neighborhoodId?: string;
    reported?: boolean;
    page?: number;
    limit?: number;
  }): Promise<Page<AdminPost>> {
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const where: Prisma.LostFoundPostWhereInput = {
      deletedAt: null,
      ...(q.status ? { status: q.status } : {}),
      ...(q.kind ? { kind: q.kind } : {}),
      ...(q.category ? { category: q.category } : {}),
      // Accepted by the shared query DTO but ignored until K-118: the panel's neighborhood filter showed everything.
      ...(q.neighborhoodId ? { neighborhoodId: q.neighborhoodId } : {}),
      ...(q.reported === true ? { openReportCount: { gt: 0 } } : q.reported === false ? { openReportCount: 0 } : {}),
    };
    const orderBy: Prisma.LostFoundPostOrderByWithRelationInput[] = q.reported
      ? [{ openReportCount: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }]
      : q.status === 'PENDING_REVIEW'
        ? [{ createdAt: 'asc' }, { id: 'asc' }]
        : [{ createdAt: 'desc' }, { id: 'desc' }];
    const [total, rows] = await Promise.all([
      this.prisma.lostFoundPost.count({ where }),
      // The review queue is oldest first so nothing waits forever; other views newest first.
      this.prisma.lostFoundPost.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { items: await Promise.all(rows.map((r) => this.adminOf(r))), total, page, limit };
  }

  async adminOne(id: string): Promise<AdminPost> {
    const row = await this.prisma.lostFoundPost.findFirst({ where: { id, deletedAt: null } });
    if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return this.adminOf(row);
  }

  async approve(id: string, actor: StaffActor): Promise<AdminPost> {
    const now = this.clock.now();
    await this.prisma.$transaction(async (tx) => {
      const moved = await tx.lostFoundPost.updateMany({
        where: { id, deletedAt: null, status: 'PENDING_REVIEW' },
        data: { status: 'PUBLISHED', publishedAt: now, reviewedById: actor.actorId, rejectionReason: null, openReportCount: 0 },
      });
      if (moved.count !== 1) throw await this.notPending(tx, id);
      await this.closeReports(tx, id, now);
      await auditInTx(tx, actor, { action: 'LOST_FOUND_APPROVED', entity: 'lost_found_post', entityId: id, diff: { status: 'PUBLISHED' } });
    });
    return this.adminOne(id);
  }

  async reject(id: string, reason: string, actor: StaffActor): Promise<AdminPost> {
    await this.prisma.$transaction(async (tx) => {
      const moved = await tx.lostFoundPost.updateMany({
        where: { id, deletedAt: null, status: 'PENDING_REVIEW' },
        data: { status: 'REJECTED', rejectionReason: reason.trim(), reviewedById: actor.actorId, contactPhone: null, openReportCount: 0 },
      });
      if (moved.count !== 1) throw await this.notPending(tx, id);
      await this.closeReports(tx, id, this.clock.now());
      await auditInTx(tx, actor, { action: 'LOST_FOUND_REJECTED', entity: 'lost_found_post', entityId: id, diff: { status: 'REJECTED', reason } });
    });
    await this.media.purge({ lostFoundPostId: id });
    return this.adminOne(id);
  }

  /** Takes a published (or waiting) post off the board. */
  async remove(id: string, note: string | undefined, actor: StaffActor): Promise<AdminPost> {
    const now = this.clock.now();
    await this.prisma.$transaction(async (tx) => {
      const moved = await tx.lostFoundPost.updateMany({
        where: { id, deletedAt: null, status: { in: OPEN } },
        data: { status: 'CLOSED', closeReason: 'REMOVED', closedAt: now, contactPhone: null, reviewedById: actor.actorId, openReportCount: 0 },
      });
      if (moved.count !== 1) throw new ApiError('LOST_FOUND_CLOSED', HttpStatus.CONFLICT);
      await this.closeReports(tx, id, now);
      await auditInTx(tx, actor, { action: 'LOST_FOUND_REMOVED', entity: 'lost_found_post', entityId: id, diff: { note: note ?? null } });
    });
    await this.media.purge({ lostFoundPostId: id });
    return this.adminOne(id);
  }

  /** Moderator looked at a still-published post and keeps it: open reports are closed, the count restarts. */
  async dismissReports(id: string, actor: StaffActor): Promise<AdminPost> {
    const now = this.clock.now();
    await this.prisma.$transaction(async (tx) => {
      const moved = await tx.lostFoundPost.updateMany({
        where: { id, deletedAt: null, status: 'PUBLISHED' },
        data: { openReportCount: 0, reviewedById: actor.actorId },
      });
      if (moved.count !== 1) {
        const exists = await tx.lostFoundPost.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
        throw exists ? new ApiError('LOST_FOUND_NOT_PUBLISHED', HttpStatus.CONFLICT) : new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      }
      const closed = await this.closeReports(tx, id, now);
      await auditInTx(tx, actor, { action: 'LOST_FOUND_REPORTS_DISMISSED', entity: 'lost_found_post', entityId: id, diff: { reports: closed } });
    });
    return this.adminOne(id);
  }

  private async closeReports(tx: Prisma.TransactionClient, postId: string, at: Date): Promise<number> {
    const { count } = await tx.lostFoundReport.updateMany({ where: { postId, reviewedAt: null }, data: { reviewedAt: at } });
    return count;
  }

  // ── Housekeeping (job) ────────────────────────────────────────────────────────────────────

  /** Expired posts close; photos of closed / rejected posts are deleted from storage. */
  async sweep(): Promise<{ expired: number; photosPurged: number }> {
    const now = this.clock.now();
    const { count: expired } = await this.prisma.lostFoundPost.updateMany({
      where: { status: { in: OPEN }, expiresAt: { lte: now } },
      data: { status: 'CLOSED', closeReason: 'EXPIRED', closedAt: now, contactPhone: null },
    });
    const stale = await this.prisma.lostFoundPost.findMany({
      where: { status: { in: ['CLOSED', 'REJECTED'] }, media: { some: {} } },
      select: { id: true },
      take: 100,
    });
    for (const p of stale) await this.media.purge({ lostFoundPostId: p.id });
    return { expired, photosPurged: stale.length };
  }

  // ── Views ─────────────────────────────────────────────────────────────────────────────────

  private async notPending(tx: Prisma.TransactionClient, id: string): Promise<ApiError> {
    const exists = await tx.lostFoundPost.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
    return exists ? new ApiError('LOST_FOUND_NOT_PENDING', HttpStatus.CONFLICT) : new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
  }

  private async summaries(rows: PostRow[]): Promise<Summary[]> {
    const ids = [...new Set(rows.flatMap((r) => (r.neighborhoodId ? [r.neighborhoodId] : [])))];
    const [hoods, covers] = await Promise.all([
      ids.length ? this.prisma.neighborhood.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }) : [],
      this.media.coverViews({ lostFoundPostIds: rows.map((r) => r.id) }),
    ]);
    const names = new Map(hoods.map((h) => [h.id, h.name]));
    return rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      category: r.category,
      title: r.title,
      placeText: r.placeText,
      neighborhoodId: r.neighborhoodId,
      neighborhoodName: r.neighborhoodId ? (names.get(r.neighborhoodId) ?? null) : null,
      eventDate: dateOnly(r.eventDate),
      publishedAt: r.publishedAt,
      hasContact: r.contactPhone !== null && r.status === 'PUBLISHED',
      cover: covers.get(r.id) ?? null,
    }));
  }

  private async detailOf(row: PostRow): Promise<Detail> {
    const [[summary], photos] = await Promise.all([this.summaries([row]), this.media.views({ lostFoundPostId: row.id })]);
    return { ...summary, description: row.description, status: row.status, closeReason: row.closeReason, photos };
  }

  private async myOf(row: PostRow): Promise<MyPost> {
    return {
      ...(await this.detailOf(row)),
      contactPhone: row.contactPhone,
      moderationReasons: row.moderationReasons,
      rejectionReason: row.rejectionReason,
      expiresAt: row.expiresAt,
      createdAt: row.createdAt,
    };
  }

  private async adminOf(row: PostRow): Promise<AdminPost> {
    const reports = await this.prisma.lostFoundReport.findMany({
      where: { postId: row.id },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 50,
      select: { reason: true, note: true, createdAt: true, reviewedAt: true },
    });
    return { ...(await this.myOf(row)), userId: row.userId, openReportCount: row.openReportCount, reports };
  }
}

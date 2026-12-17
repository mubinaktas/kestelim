import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { auditInTx, StaffActor } from '../common/tx-audit';
import { CommunityMediaService, CommunityMediaView } from '../community-media/community-media.service';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ballotOrder, ContestPhase, contestPhase, rank, timelineErrors } from './contest-rules';

type ContestRow = Prisma.PhotoContestGetPayload<object>;
type EntryRow = Prisma.PhotoContestEntryGetPayload<object>;

export interface ContestInput {
  title: string;
  description: string;
  submissionsOpenAt: string;
  submissionsCloseAt: string;
  votingOpensAt: string;
  votingClosesAt: string;
  maxEntriesPerUser?: number;
}
export type ContestPatch = Partial<ContestInput>;

export interface ContestView {
  id: string;
  title: string;
  description: string;
  phase: ContestPhase;
  submissionsOpenAt: Date;
  submissionsCloseAt: Date;
  votingOpensAt: Date;
  votingClosesAt: Date;
  maxEntriesPerUser: number;
}
export interface AdminContestView extends ContestView {
  publishedAt: Date | null;
  resultsPublishedAt: Date | null;
  entryCounts: Record<string, number>;
  votes: number;
}
export interface EntryView {
  id: string;
  title: string;
  caption: string | null;
  locationName: string | null;
  photographerName: string;
  photo: CommunityMediaView | null;
}
export interface MyEntryView extends EntryView {
  contestId: string;
  status: EntryRow['status'];
  rejectionReason: string | null;
  createdAt: Date;
}
export interface AdminEntryView extends MyEntryView {
  userId: string | null;
  votes: number;
}
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
export interface EntryInput {
  title: string;
  caption?: string;
  locationName?: string;
  photographerName: string;
  rightsConsent: boolean;
}

const DAY = 86_400_000;
const TIMELINE_FIELDS = ['submissionsOpenAt', 'submissionsCloseAt', 'votingOpensAt', 'votingClosesAt', 'maxEntriesPerUser'] as const;
/** Entries that count against the per-person limit and appear in the review queue. */
const LIVE: EntryRow['status'][] = ['PENDING_REVIEW', 'APPROVED'];

const invalid = (...fields: string[]): ApiError => new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields });

/** "Hemşehri Objektifi" photo contest (CLAUDE.md §7; docs/KARARLAR.md K-089). */
@Injectable()
export class PhotoContestService {
  private readonly logger = new Logger(PhotoContestService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly media: CommunityMediaService,
  ) {}

  // ── Public ────────────────────────────────────────────────────────────────────────────────

  /** Published contests that ended less than a year ago (the archive stays browsable), newest first. */
  async list(): Promise<ContestView[]> {
    const now = this.clock.now();
    const rows = await this.prisma.photoContest.findMany({
      where: { deletedAt: null, publishedAt: { not: null }, votingClosesAt: { gt: new Date(now.getTime() - 365 * DAY) } },
      orderBy: [{ submissionsOpenAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map((r) => this.view(r, now));
  }

  async detail(id: string): Promise<ContestView> {
    return this.view(await this.visible(id), this.clock.now());
  }

  /** Approved photos for the voting gallery, in a stable order that favours nobody. Hidden until voting starts. */
  async entries(id: string, page = 1, limit = 20): Promise<Page<EntryView>> {
    const now = this.clock.now();
    const contest = await this.visible(id);
    if (!['VOTING', 'COUNTING', 'RESULTS'].includes(contestPhase(contest, now))) throw new ApiError('CONTEST_PHASE', HttpStatus.CONFLICT);
    const all = ballotOrder(id, await this.prisma.photoContestEntry.findMany({ where: { contestId: id, status: 'APPROVED' } }));
    const slice = all.slice((page - 1) * limit, page * limit);
    return { items: await this.entryViews(slice), total: all.length, page, limit };
  }

  /** Counts and ranking are public only once staff published them. */
  async results(id: string): Promise<{ contestId: string; totalVotes: number; ranking: (EntryView & { rank: number; votes: number })[] }> {
    const contest = await this.visible(id);
    if (contestPhase(contest, this.clock.now()) !== 'RESULTS') throw new ApiError('CONTEST_RESULTS_NOT_READY', HttpStatus.CONFLICT);
    return this.ranking(id);
  }

  // ── Citizen ───────────────────────────────────────────────────────────────────────────────

  /** One photo per entry; every entry is reviewed before anyone sees it. Same Idempotency-Key returns the first entry. */
  async submit(
    userId: string,
    contestId: string,
    input: EntryInput,
    idempotencyKey: string,
    files: { buffer: Buffer }[] | undefined,
  ): Promise<{ entry: MyEntryView; created: boolean }> {
    const existing = await this.prisma.photoContestEntry.findUnique({ where: { userId_idempotencyKey: { userId, idempotencyKey } } });
    if (existing) return { entry: await this.myView(existing), created: false };

    const now = this.clock.now();
    const contest = await this.visible(contestId);
    if (contestPhase(contest, now) !== 'SUBMISSIONS') throw new ApiError('CONTEST_PHASE', HttpStatus.CONFLICT);
    if (!input.rightsConsent) throw invalid('rightsConsent');
    if (!files?.length) throw invalid('photo');
    const [image] = this.media.prepare(files, 1);
    const used = await this.prisma.photoContestEntry.count({ where: { contestId, userId, status: { in: LIVE } } });
    if (used >= contest.maxEntriesPerUser) throw new ApiError('CONTEST_ENTRY_LIMIT', HttpStatus.CONFLICT);

    let row: EntryRow;
    try {
      row = await this.prisma.photoContestEntry.create({
        data: {
          contestId,
          userId,
          title: input.title.trim(),
          caption: input.caption?.trim() || null,
          locationName: input.locationName?.trim() || null,
          photographerName: input.photographerName.trim(),
          rightsConsentAt: now,
          idempotencyKey,
        },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const again = await this.prisma.photoContestEntry.findUniqueOrThrow({ where: { userId_idempotencyKey: { userId, idempotencyKey } } });
        return { entry: await this.myView(again), created: false };
      }
      throw err;
    }
    try {
      await this.media.attach({ contestEntryId: row.id }, [image], userId);
    } catch (err) {
      // An entry without its photo is useless: take it back so the person can retry (and keep the quota).
      await this.prisma.photoContestEntry.delete({ where: { id: row.id } }).catch(() => undefined);
      this.logger.warn(`entry photo failed, entry=${row.id} removed: ${String(err)}`);
      throw err instanceof ApiError ? err : new ApiError('MEDIA_UNAVAILABLE', HttpStatus.SERVICE_UNAVAILABLE);
    }
    return { entry: await this.myView(row), created: true };
  }

  async myEntries(userId: string): Promise<MyEntryView[]> {
    const rows = await this.prisma.photoContestEntry.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100 });
    return Promise.all(rows.map((r) => this.myView(r)));
  }

  /** The author may take an entry back until voting starts (afterwards votes depend on it; account deletion still works). */
  async withdraw(userId: string, entryId: string): Promise<MyEntryView> {
    const row = await this.prisma.photoContestEntry.findFirst({ where: { id: entryId, userId }, include: { contest: true } });
    if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    if (!LIVE.includes(row.status)) throw new ApiError('CONTEST_ENTRY_NOT_PENDING', HttpStatus.CONFLICT);
    if (this.clock.now() >= row.contest.votingOpensAt) throw new ApiError('CONTEST_PHASE', HttpStatus.CONFLICT);
    const updated = await this.prisma.photoContestEntry.update({ where: { id: entryId }, data: { status: 'WITHDRAWN' } });
    await this.media.purge({ contestEntryId: entryId });
    return this.myView(updated);
  }

  /** One vote per account and contest; own photos cannot be voted for; the vote cannot be changed. */
  async vote(userId: string, contestId: string, entryId: string): Promise<{ contestId: string; entryId: string; votedAt: Date }> {
    const contest = await this.visible(contestId);
    if (contestPhase(contest, this.clock.now()) !== 'VOTING') throw new ApiError('CONTEST_PHASE', HttpStatus.CONFLICT);
    const entry = await this.prisma.photoContestEntry.findFirst({ where: { id: entryId, contestId, status: 'APPROVED' } });
    if (!entry) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    if (entry.userId === userId) throw new ApiError('CONTEST_OWN_ENTRY', HttpStatus.FORBIDDEN);
    try {
      const v = await this.prisma.photoContestVote.create({ data: { contestId, entryId, userId } });
      return { contestId, entryId, votedAt: v.createdAt };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') throw new ApiError('CONTEST_ALREADY_VOTED', HttpStatus.CONFLICT);
      throw err;
    }
  }

  async myVotes(userId: string): Promise<{ contestId: string; entryId: string; votedAt: Date }[]> {
    const rows = await this.prisma.photoContestVote.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100 });
    return rows.map((v) => ({ contestId: v.contestId, entryId: v.entryId, votedAt: v.createdAt }));
  }

  // ── Staff ─────────────────────────────────────────────────────────────────────────────────

  async adminList(): Promise<AdminContestView[]> {
    const rows = await this.prisma.photoContest.findMany({ where: { deletedAt: null }, orderBy: [{ submissionsOpenAt: 'desc' }, { id: 'desc' }], take: 100 });
    return Promise.all(rows.map((r) => this.adminView(r)));
  }

  async adminOne(id: string): Promise<AdminContestView> {
    return this.adminView(await this.any(id));
  }

  async create(input: ContestInput, actor: StaffActor): Promise<AdminContestView> {
    const data = this.parse(input);
    const row = await this.prisma.$transaction(async (tx) => {
      const created = await tx.photoContest.create({ data: { ...data, createdById: actor.actorId } });
      await auditInTx(tx, actor, { action: 'PHOTO_CONTEST_CREATED', entity: 'photo_contest', entityId: created.id, diff: { after: input } });
      return created;
    });
    return this.adminView(row);
  }

  /** Draft: everything; published: title and description only (people planned around the dates). */
  async update(id: string, patch: ContestPatch, actor: StaffActor): Promise<AdminContestView> {
    const row = await this.any(id);
    if (row.publishedAt && TIMELINE_FIELDS.some((f) => patch[f] !== undefined)) throw new ApiError('CONTEST_PUBLISHED', HttpStatus.CONFLICT);
    const merged = this.parse({
      title: patch.title ?? row.title,
      description: patch.description ?? row.description,
      submissionsOpenAt: patch.submissionsOpenAt ?? row.submissionsOpenAt.toISOString(),
      submissionsCloseAt: patch.submissionsCloseAt ?? row.submissionsCloseAt.toISOString(),
      votingOpensAt: patch.votingOpensAt ?? row.votingOpensAt.toISOString(),
      votingClosesAt: patch.votingClosesAt ?? row.votingClosesAt.toISOString(),
      maxEntriesPerUser: patch.maxEntriesPerUser ?? row.maxEntriesPerUser,
    });
    const saved = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.photoContest.update({ where: { id }, data: merged });
      await auditInTx(tx, actor, { action: 'PHOTO_CONTEST_UPDATED', entity: 'photo_contest', entityId: id, diff: { patch } });
      return updated;
    });
    return this.adminView(saved);
  }

  async publish(id: string, actor: StaffActor): Promise<AdminContestView> {
    const row = await this.any(id);
    if (row.publishedAt) return this.adminView(row);
    if (row.submissionsCloseAt <= this.clock.now()) throw invalid('submissionsCloseAt'); // nothing left to enter
    const saved = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.photoContest.update({ where: { id }, data: { publishedAt: this.clock.now() } });
      await auditInTx(tx, actor, { action: 'PHOTO_CONTEST_PUBLISHED', entity: 'photo_contest', entityId: id, diff: {} });
      return updated;
    });
    return this.adminView(saved);
  }

  /** Drafts only; a published contest has people's photos and votes in it. */
  async remove(id: string, actor: StaffActor): Promise<void> {
    const row = await this.any(id);
    if (row.publishedAt) throw new ApiError('CONTEST_PUBLISHED', HttpStatus.CONFLICT);
    await this.prisma.$transaction(async (tx) => {
      await tx.photoContest.update({ where: { id }, data: { deletedAt: this.clock.now() } });
      await auditInTx(tx, actor, { action: 'PHOTO_CONTEST_DELETED', entity: 'photo_contest', entityId: id, diff: {} });
    });
  }

  async adminEntries(contestId: string, q: { status?: EntryRow['status']; page?: number; limit?: number }): Promise<Page<AdminEntryView>> {
    await this.any(contestId);
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const where: Prisma.PhotoContestEntryWhereInput = { contestId, ...(q.status ? { status: q.status } : {}) };
    const [total, rows] = await Promise.all([
      this.prisma.photoContestEntry.count({ where }),
      this.prisma.photoContestEntry.findMany({ where, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], skip: (page - 1) * limit, take: limit }),
    ]);
    const votes = await this.voteCounts(contestId);
    const mine = await Promise.all(rows.map((r) => this.myView(r)));
    return { items: mine.map((m, i) => ({ ...m, userId: rows[i].userId, votes: votes.get(m.id) ?? 0 })), total, page, limit };
  }

  async approve(entryId: string, actor: StaffActor): Promise<AdminEntryView> {
    await this.review(entryId, 'APPROVED', null, actor, ['PENDING_REVIEW']);
    return this.adminEntry(entryId);
  }

  /** Rejects a waiting entry, or pulls an approved one (its votes are deleted so those voters may vote again). */
  async reject(entryId: string, reason: string, actor: StaffActor): Promise<AdminEntryView> {
    await this.review(entryId, 'REJECTED', reason.trim(), actor, ['PENDING_REVIEW', 'APPROVED']);
    await this.media.purge({ contestEntryId: entryId });
    return this.adminEntry(entryId);
  }

  /** Live counts at any time (staff only). */
  async adminResults(id: string): Promise<{ contestId: string; totalVotes: number; ranking: (EntryView & { rank: number; votes: number })[] }> {
    await this.any(id);
    return this.ranking(id);
  }

  /** Publishes the ranking; only after voting closed. The ranking is computed live afterwards (withdrawn entries drop out). */
  async publishResults(id: string, actor: StaffActor): Promise<AdminContestView> {
    const row = await this.any(id);
    if (contestPhase(row, this.clock.now()) !== 'COUNTING') throw new ApiError('CONTEST_PHASE', HttpStatus.CONFLICT);
    const saved = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.photoContest.update({ where: { id }, data: { resultsPublishedAt: this.clock.now() } });
      await auditInTx(tx, actor, { action: 'PHOTO_CONTEST_RESULTS_PUBLISHED', entity: 'photo_contest', entityId: id, diff: {} });
      return updated;
    });
    return this.adminView(saved);
  }

  // ── Housekeeping (job) ────────────────────────────────────────────────────────────────────

  /** Photos of rejected / withdrawn entries (e.g. after account deletion) are deleted from storage. */
  async sweep(): Promise<{ photosPurged: number }> {
    const stale = await this.prisma.photoContestEntry.findMany({
      where: { status: { in: ['REJECTED', 'WITHDRAWN'] }, media: { some: {} } },
      select: { id: true },
      take: 100,
    });
    for (const e of stale) await this.media.purge({ contestEntryId: e.id });
    return { photosPurged: stale.length };
  }

  // ── Helpers ───────────────────────────────────────────────────────────────────────────────

  private parse(input: ContestInput): Prisma.PhotoContestUncheckedCreateInput {
    const times = {
      submissionsOpenAt: new Date(input.submissionsOpenAt),
      submissionsCloseAt: new Date(input.submissionsCloseAt),
      votingOpensAt: new Date(input.votingOpensAt),
      votingClosesAt: new Date(input.votingClosesAt),
    };
    const errors = timelineErrors(times);
    if (errors.length) throw new ApiError('DATE_RANGE_INVALID', HttpStatus.BAD_REQUEST, { fields: errors });
    return { title: input.title.trim(), description: input.description.trim(), ...times, maxEntriesPerUser: input.maxEntriesPerUser ?? 3 };
  }

  private async visible(id: string): Promise<ContestRow> {
    const row = await this.prisma.photoContest.findFirst({ where: { id, deletedAt: null, publishedAt: { not: null } } });
    if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return row;
  }

  private async any(id: string): Promise<ContestRow> {
    const row = await this.prisma.photoContest.findFirst({ where: { id, deletedAt: null } });
    if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return row;
  }

  private async review(
    entryId: string,
    status: 'APPROVED' | 'REJECTED',
    reason: string | null,
    actor: StaffActor,
    from: EntryRow['status'][],
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const entry = await tx.photoContestEntry.findUnique({ where: { id: entryId }, include: { contest: true } });
      if (!entry) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      if (!from.includes(entry.status)) throw new ApiError('CONTEST_ENTRY_NOT_PENDING', HttpStatus.CONFLICT);
      if (this.clock.now() >= entry.contest.votingClosesAt) throw new ApiError('CONTEST_PHASE', HttpStatus.CONFLICT); // the result must not move after the vote
      const moved = await tx.photoContestEntry.updateMany({
        where: { id: entryId, status: { in: from } },
        data: { status, rejectionReason: reason, reviewedById: actor.actorId },
      });
      if (moved.count !== 1) throw new ApiError('CONTEST_ENTRY_NOT_PENDING', HttpStatus.CONFLICT);
      if (status === 'REJECTED') await tx.photoContestVote.deleteMany({ where: { entryId } });
      await auditInTx(tx, actor, {
        action: status === 'APPROVED' ? 'PHOTO_CONTEST_ENTRY_APPROVED' : 'PHOTO_CONTEST_ENTRY_REJECTED',
        entity: 'photo_contest_entry',
        entityId: entryId,
        diff: { from: entry.status, to: status, reason },
      });
    });
  }

  private async voteCounts(contestId: string): Promise<Map<string, number>> {
    const groups = await this.prisma.photoContestVote.groupBy({ by: ['entryId'], where: { contestId }, _count: { _all: true } });
    return new Map(groups.map((g) => [g.entryId, g._count._all]));
  }

  private async ranking(contestId: string): Promise<{ contestId: string; totalVotes: number; ranking: (EntryView & { rank: number; votes: number })[] }> {
    const [entries, counts] = await Promise.all([
      this.prisma.photoContestEntry.findMany({ where: { contestId, status: 'APPROVED' } }),
      this.voteCounts(contestId),
    ]);
    const ranked = rank(entries.map((e) => ({ id: e.id, createdAt: e.createdAt, votes: counts.get(e.id) ?? 0 })));
    const views = new Map((await this.entryViews(entries)).map((v) => [v.id, v]));
    return {
      contestId,
      totalVotes: ranked.reduce((n, r) => n + r.votes, 0),
      ranking: ranked.map((r) => ({ ...views.get(r.id)!, rank: r.rank, votes: r.votes })),
    };
  }

  private view(r: ContestRow, now: Date): ContestView {
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      phase: contestPhase(r, now),
      submissionsOpenAt: r.submissionsOpenAt,
      submissionsCloseAt: r.submissionsCloseAt,
      votingOpensAt: r.votingOpensAt,
      votingClosesAt: r.votingClosesAt,
      maxEntriesPerUser: r.maxEntriesPerUser,
    };
  }

  private async adminView(r: ContestRow): Promise<AdminContestView> {
    const [groups, votes] = await Promise.all([
      this.prisma.photoContestEntry.groupBy({ by: ['status'], where: { contestId: r.id }, _count: { _all: true } }),
      this.prisma.photoContestVote.count({ where: { contestId: r.id } }),
    ]);
    return {
      ...this.view(r, this.clock.now()),
      publishedAt: r.publishedAt,
      resultsPublishedAt: r.resultsPublishedAt,
      entryCounts: Object.fromEntries(groups.map((g) => [g.status, g._count._all])),
      votes,
    };
  }

  private async entryViews(rows: EntryRow[]): Promise<EntryView[]> {
    const covers = await this.media.coverViews({ contestEntryIds: rows.map((r) => r.id) });
    return rows.map((e) => ({
      id: e.id,
      title: e.title,
      caption: e.caption,
      locationName: e.locationName,
      photographerName: e.photographerName,
      photo: covers.get(e.id) ?? null,
    }));
  }

  private async myView(r: EntryRow): Promise<MyEntryView> {
    const [v] = await this.entryViews([r]);
    return { ...v, contestId: r.contestId, status: r.status, rejectionReason: r.rejectionReason, createdAt: r.createdAt };
  }

  private async adminEntry(id: string): Promise<AdminEntryView> {
    const r = await this.prisma.photoContestEntry.findUniqueOrThrow({ where: { id } });
    const votes = await this.prisma.photoContestVote.count({ where: { entryId: id } });
    return { ...(await this.myView(r)), userId: r.userId, votes };
  }
}

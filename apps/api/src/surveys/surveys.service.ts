import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { auditInTx, StaffActor } from '../common/tx-audit';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BallotAnswer, ballotErrors, MIN_GROUP_SIZE, percent, surveyStatus, SurveyStatus } from './survey-rules';

const DAY = 86_400_000;
/** Closed surveys stay listed this long so people can see the results. */
const CLOSED_VISIBLE_MS = 30 * DAY;

const SURVEY_INCLUDE = {
  questions: { orderBy: { position: 'asc' }, include: { options: { orderBy: { position: 'asc' } } } },
} as const;
type SurveyRow = Prisma.SurveyGetPayload<{ include: typeof SURVEY_INCLUDE }>;

export interface SurveySummary {
  id: string;
  title: string;
  description: string;
  neighborhoodIds: string[];
  opensAt: Date;
  closesAt: Date;
  status: SurveyStatus;
  resultsAvailable: boolean;
}

export interface SurveyDetail extends SurveySummary {
  questions: {
    id: string;
    text: string;
    kind: 'SINGLE' | 'MULTI';
    maxChoices: number | null;
    required: boolean;
    options: { id: string; text: string }[];
  }[];
}

export interface AdminSurvey extends SurveyDetail {
  publishedAt: Date | null;
  resultsPublic: boolean;
  ballots: number;
}

export interface SurveyResults {
  surveyId: string;
  ballots: number;
  questions: { id: string; text: string; kind: 'SINGLE' | 'MULTI'; options: { id: string; text: string; count: number; percent: number }[] }[];
  byNeighborhood?: { neighborhoodId: string | null; name: string | null; ballots: number }[];
}

export interface SurveyInput {
  title?: string;
  description?: string;
  neighborhoodIds?: string[];
  opensAt?: string;
  closesAt?: string;
  resultsPublic?: boolean;
  questions?: { text: string; kind: 'SINGLE' | 'MULTI'; maxChoices?: number; required?: boolean; options: string[] }[];
}

const AFTER_PUBLISH = ['title', 'description', 'closesAt', 'resultsPublic'];

function invalid(fields: string[]): ApiError {
  return new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields });
}

/** Citizen surveys with a secret ballot (CLAUDE.md §6.7, K-087). */
@Injectable()
export class SurveysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  // ── Public ────────────────────────────────────────────────────────────────────────────────

  async list(neighborhoodId?: string): Promise<SurveySummary[]> {
    const now = this.clock.now();
    const rows = await this.prisma.survey.findMany({
      where: {
        deletedAt: null,
        publishedAt: { not: null },
        opensAt: { lte: now },
        closesAt: { gt: new Date(now.getTime() - CLOSED_VISIBLE_MS) },
        ...(neighborhoodId ? { OR: [{ neighborhoodIds: { isEmpty: true } }, { neighborhoodIds: { has: neighborhoodId } }] } : {}),
      },
      include: SURVEY_INCLUDE,
    });
    const items = rows.map((r) => this.summary(r, now));
    // Open first (closing soonest), then closed (most recent first).
    return items.sort((a, b) =>
      a.status !== b.status ? (a.status === 'OPEN' ? -1 : 1) : a.status === 'OPEN' ? +a.closesAt - +b.closesAt : +b.closesAt - +a.closesAt,
    );
  }

  async detail(id: string): Promise<SurveyDetail> {
    const now = this.clock.now();
    const row = await this.visible(id, now);
    return { ...this.summary(row, now), questions: this.questions(row) };
  }

  /** Public results only after closing (no bandwagon while voting) and if the survey allows it. */
  async publicResults(id: string): Promise<SurveyResults> {
    const now = this.clock.now();
    const row = await this.visible(id, now);
    if (!this.summary(row, now).resultsAvailable) throw new ApiError('FORBIDDEN', HttpStatus.FORBIDDEN);
    return this.results(row, false);
  }

  // ── Citizen ───────────────────────────────────────────────────────────────────────────────

  async vote(userId: string, id: string, answers: BallotAnswer[]): Promise<{ surveyId: string; votedAt: Date }> {
    const now = this.clock.now();
    const row = await this.visible(id, now);
    if (surveyStatus(row, now) !== 'OPEN') throw new ApiError('SURVEY_CLOSED', HttpStatus.CONFLICT);
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { neighborhoodId: true } });
    if (row.neighborhoodIds.length && (!user?.neighborhoodId || !row.neighborhoodIds.includes(user.neighborhoodId))) {
      throw new ApiError('SURVEY_NOT_ELIGIBLE', HttpStatus.FORBIDDEN);
    }
    const errors = ballotErrors(
      row.questions.map((q) => ({ id: q.id, kind: q.kind, maxChoices: q.maxChoices, required: q.required, optionIds: q.options.map((o) => o.id) })),
      answers,
    );
    if (errors.length) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['answers'], questionIds: errors });
    try {
      // The ballot ("voted") and the choices are written in one transaction but never linked.
      const ballot = await this.prisma.$transaction(async (tx) => {
        const b = await tx.surveyBallot.create({ data: { surveyId: id, userId, neighborhoodId: user?.neighborhoodId ?? null } });
        await tx.surveyAnswer.createMany({
          data: answers.flatMap((a) => a.optionIds.map((optionId) => ({ surveyId: id, questionId: a.questionId, optionId }))),
        });
        return b;
      });
      return { surveyId: id, votedAt: ballot.createdAt };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') throw new ApiError('SURVEY_ALREADY_VOTED', HttpStatus.CONFLICT);
      throw err;
    }
  }

  async myVotes(userId: string): Promise<{ surveyId: string; votedAt: Date }[]> {
    const rows = await this.prisma.surveyBallot.findMany({ where: { userId }, select: { surveyId: true, createdAt: true }, orderBy: { createdAt: 'desc' } });
    return rows.map((r) => ({ surveyId: r.surveyId, votedAt: r.createdAt }));
  }

  // ── Panel ─────────────────────────────────────────────────────────────────────────────────

  async adminList(): Promise<AdminSurvey[]> {
    const now = this.clock.now();
    const rows = await this.prisma.survey.findMany({
      where: { deletedAt: null },
      include: { ...SURVEY_INCLUDE, _count: { select: { ballots: true } } },
      orderBy: { opensAt: 'desc' },
    });
    return rows.map((r) => this.toAdmin(r, r._count.ballots, now));
  }

  async adminOne(id: string): Promise<AdminSurvey> {
    const row = await this.load(this.prisma, id);
    return this.toAdmin(row, await this.prisma.surveyBallot.count({ where: { surveyId: id } }), this.clock.now());
  }

  async adminResults(id: string): Promise<SurveyResults> {
    return this.results(await this.load(this.prisma, id), true);
  }

  async create(input: SurveyInput, actor: StaffActor): Promise<AdminSurvey> {
    await this.validate(input, null);
    return this.prisma.$transaction(async (tx) => {
      const s = await tx.survey.create({
        data: {
          title: input.title!.trim(),
          description: input.description!.trim(),
          neighborhoodIds: input.neighborhoodIds ?? [],
          opensAt: new Date(input.opensAt!),
          closesAt: new Date(input.closesAt!),
          resultsPublic: input.resultsPublic ?? true,
          createdById: actor.actorId,
        },
      });
      await this.writeQuestions(tx, s.id, input.questions!);
      const view = this.toAdmin(await this.load(tx, s.id), 0, this.clock.now());
      await auditInTx(tx, actor, { action: 'SURVEY_CREATED', entity: 'survey', entityId: s.id, diff: { after: view } });
      return view;
    });
  }

  async update(id: string, patch: SurveyInput, actor: StaffActor): Promise<AdminSurvey> {
    return this.prisma.$transaction(async (tx) => {
      const current = await this.load(tx, id);
      if (current.publishedAt && Object.keys(patch).some((k) => patch[k as keyof SurveyInput] !== undefined && !AFTER_PUBLISH.includes(k))) {
        throw new ApiError('SURVEY_PUBLISHED', HttpStatus.CONFLICT);
      }
      await this.validate(patch, current);
      const data: Prisma.SurveyUpdateInput = {
        ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
        ...(patch.description !== undefined ? { description: patch.description.trim() } : {}),
        ...(patch.neighborhoodIds !== undefined ? { neighborhoodIds: patch.neighborhoodIds } : {}),
        ...(patch.opensAt !== undefined ? { opensAt: new Date(patch.opensAt) } : {}),
        ...(patch.closesAt !== undefined ? { closesAt: new Date(patch.closesAt) } : {}),
        ...(patch.resultsPublic !== undefined ? { resultsPublic: patch.resultsPublic } : {}),
      };
      await tx.survey.update({ where: { id }, data });
      if (patch.questions) {
        await tx.surveyQuestion.deleteMany({ where: { surveyId: id } });
        await this.writeQuestions(tx, id, patch.questions);
      }
      const view = this.toAdmin(await this.load(tx, id), await tx.surveyBallot.count({ where: { surveyId: id } }), this.clock.now());
      await auditInTx(tx, actor, { action: 'SURVEY_UPDATED', entity: 'survey', entityId: id, diff: { patch } });
      return view;
    });
  }

  async publish(id: string, actor: StaffActor): Promise<AdminSurvey> {
    const now = this.clock.now();
    return this.prisma.$transaction(async (tx) => {
      const current = await this.load(tx, id);
      if (current.publishedAt) return this.toAdmin(current, await tx.surveyBallot.count({ where: { surveyId: id } }), now);
      if (current.closesAt <= now) throw invalid(['closesAt']);
      await tx.survey.update({ where: { id }, data: { publishedAt: now } });
      await auditInTx(tx, actor, { action: 'SURVEY_PUBLISHED', entity: 'survey', entityId: id, diff: null });
      return this.toAdmin(await this.load(tx, id), 0, now);
    });
  }

  /** Ends voting now (closesAt = now). */
  async close(id: string, actor: StaffActor): Promise<AdminSurvey> {
    const now = this.clock.now();
    return this.prisma.$transaction(async (tx) => {
      const current = await this.load(tx, id);
      if (!current.publishedAt || current.closesAt <= now) throw new ApiError('SURVEY_CLOSED', HttpStatus.CONFLICT);
      await tx.survey.update({ where: { id }, data: { closesAt: now, ...(current.opensAt > now ? { opensAt: new Date(now.getTime() - 1) } : {}) } });
      await auditInTx(tx, actor, { action: 'SURVEY_CLOSED', entity: 'survey', entityId: id, diff: { closesAt: now } });
      return this.toAdmin(await this.load(tx, id), await tx.surveyBallot.count({ where: { surveyId: id } }), now);
    });
  }

  /** Drafts and closed surveys only: citizens' votes on an open survey must not vanish (§9). */
  async remove(id: string, actor: StaffActor): Promise<void> {
    const now = this.clock.now();
    await this.prisma.$transaction(async (tx) => {
      const current = await this.load(tx, id);
      if (current.publishedAt && current.closesAt > now) throw new ApiError('SURVEY_PUBLISHED', HttpStatus.CONFLICT);
      await tx.survey.update({ where: { id }, data: { deletedAt: now } });
      await auditInTx(tx, actor, { action: 'SURVEY_DELETED', entity: 'survey', entityId: id, diff: { title: current.title } });
    });
  }

  // ── helpers ───────────────────────────────────────────────────────────────────────────────

  private async visible(id: string, now: Date): Promise<SurveyRow> {
    const row = await this.prisma.survey.findFirst({
      where: { id, deletedAt: null, publishedAt: { not: null }, opensAt: { lte: now } },
      include: SURVEY_INCLUDE,
    });
    if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return row;
  }

  private async load(db: Prisma.TransactionClient | PrismaService, id: string): Promise<SurveyRow> {
    const row = await db.survey.findFirst({ where: { id, deletedAt: null }, include: SURVEY_INCLUDE });
    if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return row;
  }

  private async validate(v: SurveyInput, current: SurveyRow | null): Promise<void> {
    const now = this.clock.now();
    const opensAt = v.opensAt !== undefined ? new Date(v.opensAt) : current?.opensAt;
    const closesAt = v.closesAt !== undefined ? new Date(v.closesAt) : current?.closesAt;
    const errors: string[] = [];
    if (!opensAt || !closesAt || closesAt <= opensAt || closesAt.getTime() - opensAt.getTime() > 366 * DAY) errors.push('closesAt');
    if (current?.publishedAt && v.closesAt !== undefined && closesAt! <= now) errors.push('closesAt');
    for (const [i, q] of (v.questions ?? []).entries()) {
      if (q.maxChoices !== undefined && (q.kind !== 'MULTI' || q.maxChoices > q.options.length)) errors.push(`questions.${i}.maxChoices`);
    }
    if (errors.length) throw invalid([...new Set(errors)]);
    const ids = v.neighborhoodIds ?? [];
    if (ids.length && (await this.prisma.neighborhood.count({ where: { id: { in: ids } } })) !== ids.length) throw invalid(['neighborhoodIds']);
  }

  private async writeQuestions(tx: Prisma.TransactionClient, surveyId: string, questions: NonNullable<SurveyInput['questions']>): Promise<void> {
    for (const [position, q] of questions.entries()) {
      await tx.surveyQuestion.create({
        data: {
          surveyId,
          position,
          text: q.text.trim(),
          kind: q.kind,
          maxChoices: q.kind === 'MULTI' ? (q.maxChoices ?? null) : null,
          required: q.required ?? true,
          options: { create: q.options.map((text, i) => ({ position: i, text: text.trim() })) },
        },
      });
    }
  }

  private async results(row: SurveyRow, forStaff: boolean): Promise<SurveyResults> {
    const [ballots, counts] = await Promise.all([
      this.prisma.surveyBallot.count({ where: { surveyId: row.id } }),
      this.prisma.surveyAnswer.groupBy({ by: ['optionId'], where: { surveyId: row.id }, _count: { _all: true } }),
    ]);
    const countOf = new Map(counts.map((c) => [c.optionId, c._count._all]));
    const result: SurveyResults = {
      surveyId: row.id,
      ballots,
      questions: row.questions.map((q) => ({
        id: q.id,
        text: q.text,
        kind: q.kind,
        options: q.options.map((o) => ({ id: o.id, text: o.text, count: countOf.get(o.id) ?? 0, percent: percent(countOf.get(o.id) ?? 0, ballots) })),
      })),
    };
    if (forStaff) {
      const turnout = await this.prisma.surveyBallot.groupBy({ by: ['neighborhoodId'], where: { surveyId: row.id }, _count: { _all: true } });
      const names = new Map(
        (await this.prisma.neighborhood.findMany({ where: { id: { in: turnout.flatMap((t) => (t.neighborhoodId ? [t.neighborhoodId] : [])) } }, select: { id: true, name: true } })).map(
          (n) => [n.id, n.name],
        ),
      );
      const shown = turnout.filter((t) => t.neighborhoodId && t._count._all >= MIN_GROUP_SIZE);
      const other = turnout.filter((t) => !shown.includes(t)).reduce((n, t) => n + t._count._all, 0);
      result.byNeighborhood = [
        ...shown.map((t) => ({ neighborhoodId: t.neighborhoodId, name: names.get(t.neighborhoodId!) ?? null, ballots: t._count._all })).sort((a, b) => b.ballots - a.ballots),
        ...(other ? [{ neighborhoodId: null, name: null, ballots: other }] : []),
      ];
    }
    return result;
  }

  private summary(r: SurveyRow, now: Date): SurveySummary {
    const status = surveyStatus(r, now);
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      neighborhoodIds: r.neighborhoodIds,
      opensAt: r.opensAt,
      closesAt: r.closesAt,
      status,
      resultsAvailable: status === 'CLOSED' && r.resultsPublic,
    };
  }

  private questions(r: SurveyRow): SurveyDetail['questions'] {
    return r.questions.map((q) => ({
      id: q.id,
      text: q.text,
      kind: q.kind,
      maxChoices: q.maxChoices,
      required: q.required,
      options: q.options.map((o) => ({ id: o.id, text: o.text })),
    }));
  }

  private toAdmin(r: SurveyRow, ballots: number, now: Date): AdminSurvey {
    return { ...this.summary(r, now), questions: this.questions(r), publishedAt: r.publishedAt, resultsPublic: r.resultsPublic, ballots };
  }
}

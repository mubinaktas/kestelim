import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { istanbulDate } from '../common/istanbul-time';
import { auditInTx, StaffActor } from '../common/tx-audit';
import type { Prisma } from '../generated/prisma/client';
import type { WasteType } from '../generated/prisma/enums';
import { addDays, isValidDate } from '../markets/market-day';
import { PrismaService } from '../prisma/prisma.service';
import { WasteDay, wasteDays } from './waste-days';

const MAX_RANGE_DAYS = 31;
const MAX_MOVE_DAYS = 14;

const day = (d: Date) => d.toISOString().slice(0, 10);
const dbDate = (s: string) => new Date(`${s}T00:00:00Z`);
const trimOrNull = (v: string | null | undefined) => (v === undefined ? undefined : v === null ? null : v.trim() || null);
const diffDays = (a: string, b: string) => Math.round((dbDate(b).getTime() - dbDate(a).getTime()) / 86_400_000);

const SCHEDULE_SELECT = {
  id: true,
  type: true,
  weekday: true,
  timeNote: true,
  note: true,
  activeFrom: true,
  activeTo: true,
  source: true,
  sourceCheckedOn: true,
  neighborhoodId: true,
  neighborhood: { select: { id: true, name: true } },
} as const;
type ScheduleRow = Prisma.WasteScheduleGetPayload<{ select: typeof SCHEDULE_SELECT }>;

const EXCEPTION_SELECT = {
  id: true,
  type: true,
  date: true,
  kind: true,
  movedTo: true,
  reason: true,
  neighborhood: { select: { id: true, name: true } },
} as const;
type ExceptionRow = Prisma.WasteExceptionGetPayload<{ select: typeof EXCEPTION_SELECT }>;

export interface WasteCalendar {
  configured: boolean;
  neighborhood: { id: string; name: string };
  days: WasteDay[];
}

export interface AdminWasteSchedule {
  id: string;
  neighborhood: { id: string; name: string };
  type: WasteType;
  weekday: number;
  timeNote: string | null;
  note: string | null;
  activeFrom: string;
  activeTo: string | null;
  source: string;
  sourceCheckedOn: string;
}

export interface AdminWasteException {
  id: string;
  neighborhood: { id: string; name: string } | null;
  type: WasteType | null;
  date: string;
  kind: 'CANCELLED' | 'MOVED';
  movedTo: string | null;
  reason: string;
}

export interface ScheduleInput {
  neighborhoodId?: string;
  type?: WasteType;
  weekday?: number;
  timeNote?: string | null;
  note?: string | null;
  activeFrom?: string;
  activeTo?: string | null;
  source?: string;
  sourceCheckedOn?: string;
}

export interface ExceptionInput {
  neighborhoodId?: string | null;
  type?: WasteType | null;
  date: string;
  kind: 'CANCELLED' | 'MOVED';
  movedTo?: string;
  reason: string;
}

/** Changing these makes the old "checked on" day meaningless (K-085, same as K-084). */
const VERIFIED = ['weekday', 'timeNote', 'activeFrom', 'activeTo', 'type', 'neighborhoodId'] as const;

function invalid(fields: string[]): ApiError {
  return new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields });
}

/** Waste collection and street-cleaning days per neighborhood (CLAUDE.md §6.7, K-085). */
@Injectable()
export class WasteService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  async calendar(q: { neighborhoodId: string; from?: string; to?: string }): Promise<WasteCalendar> {
    const from = q.from ?? istanbulDate(this.clock.now());
    const to = q.to ?? addDays(from, 6);
    if (!isValidDate(from) || !isValidDate(to) || to < from || diffDays(from, to) >= MAX_RANGE_DAYS) {
      throw new ApiError('DATE_RANGE_INVALID', HttpStatus.BAD_REQUEST);
    }
    const neighborhood = await this.prisma.neighborhood.findUnique({ where: { id: q.neighborhoodId }, select: { id: true, name: true } });
    if (!neighborhood) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND, { fields: ['neighborhoodId'] });

    const [schedules, exceptions] = await Promise.all([
      this.prisma.wasteSchedule.findMany({ where: { neighborhoodId: neighborhood.id }, select: SCHEDULE_SELECT }),
      // Exceptions whose original day or new day can touch the range.
      this.prisma.wasteException.findMany({
        where: {
          OR: [{ neighborhoodId: neighborhood.id }, { neighborhoodId: null }],
          AND: [
            {
              OR: [
                { date: { gte: dbDate(from), lte: dbDate(to) } },
                { movedTo: { gte: dbDate(from), lte: dbDate(to) } },
              ],
            },
          ],
        },
        select: { ...EXCEPTION_SELECT, neighborhoodId: true },
      }),
    ]);
    // A neighborhood-specific exception wins over a district-wide one for the same day and type.
    const specific = exceptions.filter((e) => e.neighborhoodId !== null);
    const merged = [
      ...specific,
      ...exceptions.filter((e) => e.neighborhoodId === null && !specific.some((s) => day(s.date) === day(e.date) && s.type === e.type)),
    ];
    return {
      configured: schedules.length > 0,
      neighborhood,
      days: wasteDays(
        schedules.map((s) => ({
          id: s.id,
          type: s.type,
          weekday: s.weekday,
          timeNote: s.timeNote,
          note: s.note,
          activeFrom: day(s.activeFrom),
          activeTo: s.activeTo ? day(s.activeTo) : null,
        })),
        merged.map((e) => ({ id: e.id, type: e.type, date: day(e.date), kind: e.kind, movedTo: e.movedTo ? day(e.movedTo) : null, reason: e.reason })),
        from,
        to,
      ),
    };
  }

  // ── Panel: weekly rules ───────────────────────────────────────────────────────────────────

  async listSchedules(neighborhoodId?: string): Promise<AdminWasteSchedule[]> {
    const rows = await this.prisma.wasteSchedule.findMany({
      where: neighborhoodId ? { neighborhoodId } : {},
      select: SCHEDULE_SELECT,
      orderBy: [{ neighborhood: { name: 'asc' } }, { weekday: 'asc' }, { type: 'asc' }],
    });
    return rows.map((r) => this.toSchedule(r));
  }

  async createSchedule(input: ScheduleInput, actor: StaffActor): Promise<AdminWasteSchedule> {
    const data = this.scheduleData(input);
    await this.validateSchedule(data);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.wasteSchedule.create({ data: data as Prisma.WasteScheduleUncheckedCreateInput, select: SCHEDULE_SELECT });
      const view = this.toSchedule(row);
      await auditInTx(tx, actor, { action: 'WASTE_SCHEDULE_CREATED', entity: 'waste_schedule', entityId: row.id, diff: { after: view } });
      return view;
    });
  }

  async updateSchedule(id: string, patch: ScheduleInput, actor: StaffActor): Promise<AdminWasteSchedule> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.wasteSchedule.findUnique({ where: { id } });
      if (!current) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      const data = this.scheduleData(patch);
      const before: Record<string, unknown> = {};
      const after: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(data)) {
        const old = (current as Record<string, unknown>)[k];
        const same = v instanceof Date && old instanceof Date ? v.getTime() === old.getTime() : v === old;
        if (!same) {
          before[k] = old;
          after[k] = v;
        }
      }
      if (VERIFIED.some((k) => k in after) && !('sourceCheckedOn' in after)) throw invalid(['sourceCheckedOn']);
      await this.validateSchedule({ ...current, ...data });
      if (!Object.keys(after).length) return this.toSchedule(await tx.wasteSchedule.findUniqueOrThrow({ where: { id }, select: SCHEDULE_SELECT }));
      const row = await tx.wasteSchedule.update({ where: { id }, data: after, select: SCHEDULE_SELECT });
      await auditInTx(tx, actor, { action: 'WASTE_SCHEDULE_UPDATED', entity: 'waste_schedule', entityId: id, diff: { before, after } });
      return this.toSchedule(row);
    });
  }

  /** To end a rule from a date on, set `activeTo`; delete is for mistakes. The audit row keeps it. */
  async deleteSchedule(id: string, actor: StaffActor): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.wasteSchedule.findUnique({ where: { id }, select: SCHEDULE_SELECT });
      if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      await tx.wasteSchedule.delete({ where: { id } });
      await auditInTx(tx, actor, { action: 'WASTE_SCHEDULE_DELETED', entity: 'waste_schedule', entityId: id, diff: { before: this.toSchedule(row) } });
    });
  }

  // ── Panel: exceptions ─────────────────────────────────────────────────────────────────────

  async listExceptions(q: { from?: string; to?: string }): Promise<AdminWasteException[]> {
    const from = q.from ?? addDays(istanbulDate(this.clock.now()), -7);
    const to = q.to ?? addDays(from, 90);
    if (!isValidDate(from) || !isValidDate(to) || to < from || diffDays(from, to) > 400) throw new ApiError('DATE_RANGE_INVALID', HttpStatus.BAD_REQUEST);
    const rows = await this.prisma.wasteException.findMany({
      where: { date: { gte: dbDate(from), lte: dbDate(to) } },
      select: EXCEPTION_SELECT,
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map((r) => this.toException(r));
  }

  /** Same rules for create and edit: date window, MOVED needs a nearby target day, CANCELLED has none. */
  private async checkException(input: ExceptionInput): Promise<void> {
    const today = istanbulDate(this.clock.now());
    const errors: string[] = [];
    if (!isValidDate(input.date) || diffDays(today, input.date) < -31 || diffDays(today, input.date) > 366) errors.push('date');
    if (input.kind === 'MOVED') {
      if (!input.movedTo || !isValidDate(input.movedTo) || input.movedTo === input.date || Math.abs(diffDays(input.date, input.movedTo)) > MAX_MOVE_DAYS) {
        errors.push('movedTo');
      }
    } else if (input.movedTo !== undefined) errors.push('movedTo');
    if (errors.length) throw invalid(errors);
    const neighborhoodId = input.neighborhoodId ?? null;
    if (neighborhoodId && !(await this.prisma.neighborhood.count({ where: { id: neighborhoodId } }))) throw invalid(['neighborhoodId']);
  }

  async createException(input: ExceptionInput, actor: StaffActor): Promise<AdminWasteException> {
    await this.checkException(input);
    const neighborhoodId = input.neighborhoodId ?? null;
    const type = input.type ?? null;

    return this.prisma.$transaction(async (tx) => {
      const clash = await tx.wasteException.count({ where: { neighborhoodId, type, date: dbDate(input.date) } });
      if (clash) throw new ApiError('WASTE_EXCEPTION_EXISTS', HttpStatus.CONFLICT);
      const row = await tx.wasteException.create({
        data: {
          neighborhoodId,
          type,
          date: dbDate(input.date),
          kind: input.kind,
          movedTo: input.kind === 'MOVED' ? dbDate(input.movedTo as string) : null,
          reason: input.reason.trim(),
          createdById: actor.actorId,
        },
        select: EXCEPTION_SELECT,
      });
      const view = this.toException(row);
      await auditInTx(tx, actor, { action: 'WASTE_EXCEPTION_CREATED', entity: 'waste_exception', entityId: row.id, diff: { after: view } });
      return view;
    });
  }

  /**
   * Fix a wrongly entered exception (panel: "düzenle" instead of delete + re-add, K-116). The merged record must pass
   * the create rules; switching to CANCELLED drops the target day; the same scope/day may not be taken by another one.
   */
  async updateException(id: string, patch: Partial<ExceptionInput> & { movedTo?: string | null }, actor: StaffActor): Promise<AdminWasteException> {
    const current = await this.prisma.wasteException.findUnique({ where: { id } });
    if (!current) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    const kind = patch.kind ?? current.kind;
    const merged: ExceptionInput = {
      neighborhoodId: patch.neighborhoodId === undefined ? current.neighborhoodId : patch.neighborhoodId,
      type: patch.type === undefined ? current.type : patch.type,
      date: patch.date ?? day(current.date),
      kind,
      // MOVED keeps its old target unless a new one is given; CANCELLED never has one.
      movedTo: kind === 'MOVED' ? (patch.movedTo ?? (current.movedTo ? day(current.movedTo) : undefined)) : patch.movedTo === undefined || patch.movedTo === null ? undefined : patch.movedTo,
      reason: patch.reason ?? current.reason,
    };
    await this.checkException(merged);
    const next = {
      neighborhoodId: merged.neighborhoodId ?? null,
      type: merged.type ?? null,
      date: dbDate(merged.date),
      kind: merged.kind,
      movedTo: merged.kind === 'MOVED' ? dbDate(merged.movedTo as string) : null,
      reason: merged.reason.trim(),
    };
    return this.prisma.$transaction(async (tx) => {
      const clash = await tx.wasteException.count({ where: { neighborhoodId: next.neighborhoodId, type: next.type, date: next.date, id: { not: id } } });
      if (clash) throw new ApiError('WASTE_EXCEPTION_EXISTS', HttpStatus.CONFLICT);
      const before: Record<string, unknown> = {};
      const after: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(next)) {
        const old = (current as Record<string, unknown>)[k];
        const same = v instanceof Date && old instanceof Date ? v.getTime() === old.getTime() : v === old;
        if (!same) {
          before[k] = old instanceof Date ? day(old) : old;
          after[k] = v instanceof Date ? day(v) : v;
        }
      }
      if (!Object.keys(after).length) return this.toException(await tx.wasteException.findUniqueOrThrow({ where: { id }, select: EXCEPTION_SELECT }));
      const row = await tx.wasteException.update({ where: { id }, data: next, select: EXCEPTION_SELECT });
      await auditInTx(tx, actor, { action: 'WASTE_EXCEPTION_UPDATED', entity: 'waste_exception', entityId: id, diff: { before, after } });
      return this.toException(row);
    });
  }

  async deleteException(id: string, actor: StaffActor): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.wasteException.findUnique({ where: { id }, select: EXCEPTION_SELECT });
      if (!row) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
      await tx.wasteException.delete({ where: { id } });
      await auditInTx(tx, actor, { action: 'WASTE_EXCEPTION_DELETED', entity: 'waste_exception', entityId: id, diff: { before: this.toException(row) } });
    });
  }

  // ── helpers ───────────────────────────────────────────────────────────────────────────────

  private scheduleData(p: ScheduleInput): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    const set = (k: string, v: unknown) => {
      if (v !== undefined) out[k] = v;
    };
    set('neighborhoodId', p.neighborhoodId);
    set('type', p.type);
    set('weekday', p.weekday);
    set('timeNote', trimOrNull(p.timeNote));
    set('note', trimOrNull(p.note));
    set('activeFrom', p.activeFrom === undefined ? undefined : dbDate(p.activeFrom));
    set('activeTo', p.activeTo === undefined ? undefined : p.activeTo === null ? null : dbDate(p.activeTo));
    set('source', p.source?.trim());
    set('sourceCheckedOn', p.sourceCheckedOn === undefined ? undefined : dbDate(p.sourceCheckedOn));
    return out;
  }

  private async validateSchedule(v: Record<string, unknown>): Promise<void> {
    const errors: string[] = [];
    const valid = (d: unknown) => d instanceof Date && !Number.isNaN(d.getTime()) && isValidDate(day(d));
    if (!valid(v.activeFrom)) errors.push('activeFrom');
    if (v.activeTo != null && (!valid(v.activeTo) || (valid(v.activeFrom) && (v.activeTo as Date) < (v.activeFrom as Date)))) errors.push('activeTo');
    if (!valid(v.sourceCheckedOn) || day(v.sourceCheckedOn as Date) > istanbulDate(this.clock.now())) errors.push('sourceCheckedOn');
    if (errors.length) throw invalid(errors);
    if (!(await this.prisma.neighborhood.count({ where: { id: v.neighborhoodId as string } }))) throw invalid(['neighborhoodId']);
  }

  private toSchedule(r: ScheduleRow): AdminWasteSchedule {
    return {
      id: r.id,
      neighborhood: r.neighborhood,
      type: r.type,
      weekday: r.weekday,
      timeNote: r.timeNote,
      note: r.note,
      activeFrom: day(r.activeFrom),
      activeTo: r.activeTo ? day(r.activeTo) : null,
      source: r.source,
      sourceCheckedOn: day(r.sourceCheckedOn),
    };
  }

  private toException(r: ExceptionRow): AdminWasteException {
    return {
      id: r.id,
      neighborhood: r.neighborhood,
      type: r.type,
      date: day(r.date),
      kind: r.kind,
      movedTo: r.movedTo ? day(r.movedTo) : null,
      reason: r.reason,
    };
  }
}

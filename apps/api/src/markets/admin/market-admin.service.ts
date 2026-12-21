import { HttpStatus, Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { ApiError } from '../../common/api-error';
import { redactValue } from '../../common/redact';
import { PrismaService } from '../../prisma/prisma.service';
import type { CreateExceptionDto, CreateMarketDto, MarketRuleDto, PatchMarketDto } from './market-admin.dto';

export interface StaffActor {
  actorId: string;
  ip: string | null;
  userAgent: string | null;
}

const toMinute = (hhmm: string): number => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const dateColumn = (day: string): Date => {
  const d = new Date(`${day}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== day) {
    throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['date'] });
  }
  return d;
};
const day = (d: Date) => d.toISOString().slice(0, 10);
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const invalid = (field: string) => new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: [field] });

function ruleData(r: MarketRuleDto) {
  const opens = toMinute(r.opens);
  const closes = toMinute(r.closes);
  if (closes <= opens) throw invalid('closes');
  const activeFrom = dateColumn(r.activeFrom);
  const activeTo = r.activeTo ? dateColumn(r.activeTo) : null;
  if (activeTo && activeTo < activeFrom) throw invalid('activeTo');
  return { weekday: r.weekday, opensAtMinute: opens, closesAtMinute: closes, activeFrom, activeTo };
}

const INCLUDE = {
  neighborhood: { select: { name: true } },
  schedule: { orderBy: [{ weekday: 'asc' }, { opensAtMinute: 'asc' }] },
  exceptions: { orderBy: { date: 'desc' }, take: 60 },
} satisfies Prisma.MarketInclude;

type Row = Prisma.MarketGetPayload<{ include: typeof INCLUDE }>;

function view(m: Row) {
  return {
    id: m.id,
    name: m.name,
    address: m.address,
    neighborhoodName: m.neighborhood?.name ?? null,
    active: m.active,
    source: m.source,
    rules: m.schedule.map((r) => ({
      id: r.id,
      weekday: r.weekday,
      opens: hhmm(r.opensAtMinute),
      closes: hhmm(r.closesAtMinute),
      activeFrom: day(r.activeFrom),
      activeTo: r.activeTo ? day(r.activeTo) : null,
    })),
    exceptions: m.exceptions.map((e) => ({
      id: e.id,
      date: day(e.date),
      type: e.type,
      note: e.note,
      movedAddress: e.movedAddress,
      newOpens: e.newOpensAtMinute === null ? null : hhmm(e.newOpensAtMinute),
      newCloses: e.newClosesAtMinute === null ? null : hhmm(e.newClosesAtMinute),
    })),
  };
}

/**
 * Panel-side entry of the weekly market calendar (CLAUDE.md §6.6). The municipality owns this
 * data; nothing is scraped. Every change and its audit_logs row are written in one transaction.
 */
@Injectable()
export class MarketAdminService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const rows = await this.prisma.market.findMany({ include: INCLUDE, orderBy: { name: 'asc' } });
    return rows.map(view);
  }

  async create(dto: CreateMarketDto, actor: StaffActor) {
    const rules = dto.rules.map(ruleData);
    const saved = await this.prisma.$transaction(async (tx) => {
      const m = await tx.market.create({
        data: {
          name: dto.name.trim(),
          address: dto.address.trim(),
          neighborhoodId: dto.neighborhoodId ?? null,
          lat: dto.lat ?? null,
          lng: dto.lng ?? null,
          transportInfo: dto.transportInfo ?? null,
          source: dto.source.trim(),
          sourceCheckedAt: new Date(),
          schedule: { create: rules },
        },
        include: INCLUDE,
      });
      await this.audit(tx, actor, 'MARKET_CREATED', 'market', m.id, { name: m.name, rules: dto.rules });
      return m;
    });
    return view(saved);
  }

  async patch(id: string, dto: PatchMarketDto, actor: StaffActor) {
    await this.mustExist(id);
    const data: Prisma.MarketUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.address !== undefined) data.address = dto.address.trim();
    if (dto.active !== undefined) data.active = dto.active;
    const saved = await this.prisma.$transaction(async (tx) => {
      const m = await tx.market.update({ where: { id }, data, include: INCLUDE });
      await this.audit(tx, actor, 'MARKET_UPDATED', 'market', id, dto);
      return m;
    });
    return view(saved);
  }

  async addRule(id: string, dto: MarketRuleDto, actor: StaffActor) {
    await this.mustExist(id);
    const data = ruleData(dto);
    await this.prisma.$transaction(async (tx) => {
      const r = await tx.marketSchedule.create({ data: { marketId: id, ...data } });
      await this.audit(tx, actor, 'MARKET_RULE_ADDED', 'market', id, { ruleId: r.id, ...dto });
    });
    return view(await this.load(id));
  }

  async deleteRule(ruleId: string, actor: StaffActor): Promise<void> {
    const r = await this.prisma.marketSchedule.findUnique({ where: { id: ruleId } });
    if (!r) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    await this.prisma.$transaction(async (tx) => {
      await tx.marketSchedule.delete({ where: { id: ruleId } });
      await this.audit(tx, actor, 'MARKET_RULE_DELETED', 'market', r.marketId, { ruleId, weekday: r.weekday });
    });
  }

  async addException(id: string, dto: CreateExceptionDto, actor: StaffActor) {
    await this.mustExist(id);
    const date = dateColumn(dto.date);
    const opens = dto.newOpens ? toMinute(dto.newOpens) : null;
    const closes = dto.newCloses ? toMinute(dto.newCloses) : null;
    if (dto.type === 'MOVED' && !dto.movedAddress?.trim()) throw invalid('movedAddress');
    if (dto.type === 'TIME_CHANGED' && (opens === null || closes === null || closes <= opens)) throw invalid('newOpens');
    const existing = await this.prisma.marketScheduleException.findUnique({ where: { marketId_date: { marketId: id, date } } });
    if (existing) throw new ApiError('MARKET_EXCEPTION_EXISTS', HttpStatus.CONFLICT);
    await this.prisma.$transaction(async (tx) => {
      const e = await tx.marketScheduleException.create({
        data: {
          marketId: id,
          date,
          type: dto.type,
          note: dto.note.trim(),
          movedAddress: dto.type === 'MOVED' ? dto.movedAddress!.trim() : null,
          newOpensAtMinute: dto.type === 'TIME_CHANGED' ? opens : null,
          newClosesAtMinute: dto.type === 'TIME_CHANGED' ? closes : null,
        },
      });
      await this.audit(tx, actor, 'MARKET_EXCEPTION_ADDED', 'market', id, { exceptionId: e.id, ...dto });
    });
    return view(await this.load(id));
  }

  async deleteException(exceptionId: string, actor: StaffActor): Promise<void> {
    const e = await this.prisma.marketScheduleException.findUnique({ where: { id: exceptionId } });
    if (!e) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    await this.prisma.$transaction(async (tx) => {
      await tx.marketScheduleException.delete({ where: { id: exceptionId } });
      await this.audit(tx, actor, 'MARKET_EXCEPTION_DELETED', 'market', e.marketId, { exceptionId, date: day(e.date) });
    });
  }

  private async mustExist(id: string): Promise<void> {
    const m = await this.prisma.market.findUnique({ where: { id }, select: { id: true } });
    if (!m) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
  }

  private load(id: string): Promise<Row> {
    return this.prisma.market.findUniqueOrThrow({ where: { id }, include: INCLUDE });
  }

  private audit(tx: Prisma.TransactionClient, a: StaffActor, action: string, entity: string, entityId: string, diff: unknown) {
    return tx.auditLog.create({
      data: {
        actorId: a.actorId,
        action,
        entity,
        entityId,
        diff: redactValue(diff) as Prisma.InputJsonValue,
        ip: a.ip,
        userAgent: a.userAgent ? a.userAgent.slice(0, 512) : null,
      },
    });
  }
}

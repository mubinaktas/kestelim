import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import type { MarketWithRules } from '../market-day';
import { MarketRepository } from '../markets.repositories';

/** DATE columns come back as Date at UTC midnight; the domain speaks YYYY-MM-DD. */
const toDay = (d: Date): string => d.toISOString().slice(0, 10);
const dateColumn = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

@Injectable()
export class PrismaMarketRepository extends MarketRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findWithRules(from: string, to: string): Promise<MarketWithRules[]> {
    const ruleInRange = {
      activeFrom: { lte: dateColumn(to) },
      OR: [{ activeTo: null }, { activeTo: { gte: dateColumn(from) } }],
    };
    const rows = await this.prisma.market.findMany({
      where: { active: true, schedule: { some: ruleInRange } },
      include: {
        neighborhood: { select: { name: true } },
        schedule: { where: ruleInRange },
        exceptions: { where: { date: { gte: dateColumn(from), lte: dateColumn(to) } } },
      },
    });

    return rows.map((m) => ({
      market: {
        id: m.id,
        name: m.name,
        neighborhoodName: m.neighborhood?.name ?? null,
        address: m.address,
        lat: m.lat,
        lng: m.lng,
        description: m.description,
        transportInfo: m.transportInfo,
      },
      rules: m.schedule.map((r) => ({
        weekday: r.weekday,
        opensAtMinute: r.opensAtMinute,
        closesAtMinute: r.closesAtMinute,
        activeFrom: toDay(r.activeFrom),
        activeTo: r.activeTo ? toDay(r.activeTo) : null,
      })),
      exceptions: m.exceptions.map((e) => ({
        date: toDay(e.date),
        type: e.type,
        note: e.note,
        movedAddress: e.movedAddress,
        movedLat: e.movedLat,
        movedLng: e.movedLng,
        newOpensAtMinute: e.newOpensAtMinute,
        newClosesAtMinute: e.newClosesAtMinute,
      })),
    }));
  }

  async hasAnySchedule(): Promise<boolean> {
    const found = await this.prisma.market.findFirst({
      where: { active: true, schedule: { some: {} } },
      select: { id: true },
    });
    return found !== null;
  }
}

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { dutyDayOf } from '../duty-window';
import {
  DutyShiftView,
  PharmacyRepository,
  PharmacyView,
  SaveSnapshotResult,
  ScrapedShift,
} from '../pharmacy.repositories';

export const PHARMACY_SELECT = {
  id: true,
  name: true,
  address: true,
  addressNote: true,
  phones: true,
  lat: true,
  lng: true,
} as const;

const SHIFT_SELECT = { startsAt: true, endsAt: true, source: true, pharmacy: { select: PHARMACY_SELECT } } as const;

/** `pharmacy_duty_days.date` is a DATE column; Prisma maps it to a Date at UTC midnight. */
export function dateColumn(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

const shiftKey = (pharmacyId: string, startsAt: Date) => `${pharmacyId}|${startsAt.getTime()}`;

@Injectable()
export class PrismaPharmacyRepository extends PharmacyRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  saveScrapedSnapshot(input: {
    sourceId: string;
    fetchedAt: Date;
    contentHash: string;
    shifts: ScrapedShift[];
  }): Promise<SaveSnapshotResult> {
    return this.prisma.$transaction(async (tx) => {
      let shiftsWritten = 0;
      let shiftsKeptManual = 0;
      const days = new Set<string>();
      const listed = new Set<string>();

      for (const { officialSourceId, record } of input.shifts) {
        const fields = {
          name: record.name,
          address: record.address,
          addressNote: record.addressNote,
          phones: record.phones,
          lat: record.lat,
          lng: record.lng,
          source: input.sourceId,
          sourceCheckedAt: input.fetchedAt,
        };
        const pharmacy = await tx.pharmacy.upsert({
          where: { officialSourceId },
          create: { officialSourceId, ...fields },
          update: fields,
          select: { id: true },
        });

        const day = dutyDayOf(record);
        days.add(day);
        listed.add(shiftKey(pharmacy.id, record.startsAt));

        const where = { pharmacyId_startsAt: { pharmacyId: pharmacy.id, startsAt: record.startsAt } };
        const existing = await tx.pharmacyDutyDay.findUnique({ where, select: { source: true } });
        if (existing?.source === 'MANUAL') {
          shiftsKeptManual++;
          continue;
        }
        await tx.pharmacyDutyDay.upsert({
          where,
          create: {
            pharmacyId: pharmacy.id,
            date: dateColumn(day),
            startsAt: record.startsAt,
            endsAt: record.endsAt,
            source: 'SCRAPER',
            fetchedAt: input.fetchedAt,
            sourceHash: input.contentHash,
          },
          update: { endsAt: record.endsAt, fetchedAt: input.fetchedAt, sourceHash: input.contentHash },
        });
        shiftsWritten++;
      }

      let shiftsRemoved = 0;
      if (days.size > 0) {
        const sameDays = await tx.pharmacyDutyDay.findMany({
          where: { source: 'SCRAPER', date: { in: [...days].map(dateColumn) } },
          select: { id: true, pharmacyId: true, startsAt: true },
        });
        const gone = sameDays.filter((s) => !listed.has(shiftKey(s.pharmacyId, s.startsAt))).map((s) => s.id);
        if (gone.length > 0) {
          shiftsRemoved = (await tx.pharmacyDutyDay.deleteMany({ where: { id: { in: gone } } })).count;
        }
      }
      return { shiftsWritten, shiftsKeptManual, shiftsRemoved };
    });
  }

  findShiftsCovering(at: Date): Promise<DutyShiftView[]> {
    return this.prisma.pharmacyDutyDay.findMany({
      where: { startsAt: { lte: at }, endsAt: { gt: at }, pharmacy: { active: true } },
      select: SHIFT_SELECT,
      orderBy: [{ startsAt: 'asc' }, { pharmacy: { name: 'asc' } }],
    });
  }

  findShiftsStartingBetween(start: Date, end: Date): Promise<DutyShiftView[]> {
    return this.prisma.pharmacyDutyDay.findMany({
      where: { startsAt: { gte: start, lt: end }, pharmacy: { active: true } },
      select: SHIFT_SELECT,
      orderBy: [{ startsAt: 'asc' }, { pharmacy: { name: 'asc' } }],
    });
  }

  findPharmacy(id: string): Promise<PharmacyView | null> {
    return this.prisma.pharmacy.findFirst({ where: { id, active: true }, select: PHARMACY_SELECT });
  }

  async latestManualChangeAt(): Promise<Date | null> {
    const agg = await this.prisma.pharmacyDutyDay.aggregate({ where: { source: 'MANUAL' }, _max: { updatedAt: true } });
    return agg._max.updatedAt;
  }
}

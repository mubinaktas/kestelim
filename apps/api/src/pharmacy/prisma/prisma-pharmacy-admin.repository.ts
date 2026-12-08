import { Injectable } from '@nestjs/common';
import type { AuditEntry } from '../../audit/audit.repository';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  AdminPharmacyView,
  AdminShiftView,
  AuditFor,
  PharmacyAdminRepository,
  PharmacyInput,
  ShiftInput,
} from '../admin/pharmacy-admin.repository';
import { dateColumn, PHARMACY_SELECT } from './prisma-pharmacy.repository';

/** Same row PrismaAuditRepository writes, but inside the caller's transaction. */
function auditRow(entry: AuditEntry): Prisma.AuditLogUncheckedCreateInput {
  const { diff, ...rest } = entry;
  const data: Prisma.AuditLogUncheckedCreateInput = { ...rest };
  if (diff !== null && diff !== undefined) data.diff = diff;
  return data;
}

const ADMIN_PHARMACY_SELECT = { ...PHARMACY_SELECT, active: true, officialSourceId: true } as const;
const ADMIN_SHIFT_SELECT = {
  id: true,
  date: true,
  startsAt: true,
  endsAt: true,
  source: true,
  updatedAt: true,
  pharmacy: { select: { id: true, name: true } },
} as const;

type PharmacyRow = Omit<AdminPharmacyView, 'sourceManaged'> & { officialSourceId: string | null };
type ShiftRow = Omit<AdminShiftView, 'date'> & { date: Date };

function toPharmacy({ officialSourceId, ...rest }: PharmacyRow): AdminPharmacyView {
  return { ...rest, sourceManaged: officialSourceId !== null };
}

function toShift(row: ShiftRow): AdminShiftView {
  return { ...row, date: row.date.toISOString().slice(0, 10) };
}

@Injectable()
export class PrismaPharmacyAdminRepository extends PharmacyAdminRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async listPharmacies(search: string | null): Promise<AdminPharmacyView[]> {
    const rows = await this.prisma.pharmacy.findMany({
      where: search ? { name: { contains: search, mode: 'insensitive' } } : {},
      select: ADMIN_PHARMACY_SELECT,
      orderBy: { name: 'asc' },
      take: 200,
    });
    return rows.map(toPharmacy);
  }

  async findPharmacy(id: string): Promise<AdminPharmacyView | null> {
    const row = await this.prisma.pharmacy.findUnique({ where: { id }, select: ADMIN_PHARMACY_SELECT });
    return row ? toPharmacy(row) : null;
  }

  createPharmacy(input: PharmacyInput, at: Date, audit: AuditFor<AdminPharmacyView>): Promise<AdminPharmacyView> {
    return this.prisma.$transaction(async (tx) => {
      const saved = toPharmacy(await tx.pharmacy.create({ data: input, select: ADMIN_PHARMACY_SELECT }));
      await tx.auditLog.create({ data: auditRow(audit(saved)) });
      return saved;
    });
  }

  updatePharmacy(
    id: string,
    patch: Partial<PharmacyInput> & { active?: boolean },
    at: Date,
    audit: AuditFor<AdminPharmacyView>,
  ): Promise<AdminPharmacyView> {
    return this.prisma.$transaction(async (tx) => {
      const saved = toPharmacy(await tx.pharmacy.update({ where: { id }, data: patch, select: ADMIN_PHARMACY_SELECT }));
      await tx.auditLog.create({ data: auditRow(audit(saved)) });
      return saved;
    });
  }

  async listShiftsStartingBetween(start: Date, end: Date): Promise<AdminShiftView[]> {
    const rows = await this.prisma.pharmacyDutyDay.findMany({
      where: { startsAt: { gte: start, lt: end } },
      select: ADMIN_SHIFT_SELECT,
      orderBy: [{ startsAt: 'asc' }, { pharmacy: { name: 'asc' } }],
    });
    return rows.map(toShift);
  }

  async findShift(id: string): Promise<AdminShiftView | null> {
    const row = await this.prisma.pharmacyDutyDay.findUnique({ where: { id }, select: ADMIN_SHIFT_SELECT });
    return row ? toShift(row) : null;
  }

  async findShiftByStart(pharmacyId: string, startsAt: Date): Promise<AdminShiftView | null> {
    const row = await this.prisma.pharmacyDutyDay.findUnique({
      where: { pharmacyId_startsAt: { pharmacyId, startsAt } },
      select: ADMIN_SHIFT_SELECT,
    });
    return row ? toShift(row) : null;
  }

  saveManualShift(input: ShiftInput, at: Date, audit: AuditFor<AdminShiftView>): Promise<AdminShiftView> {
    const fields = {
      date: dateColumn(input.date),
      endsAt: input.endsAt,
      source: 'MANUAL' as const,
      fetchedAt: at,
      sourceHash: null,
    };
    return this.prisma.$transaction(async (tx) => {
      const saved = toShift(
        await tx.pharmacyDutyDay.upsert({
          where: { pharmacyId_startsAt: { pharmacyId: input.pharmacyId, startsAt: input.startsAt } },
          create: { pharmacyId: input.pharmacyId, startsAt: input.startsAt, ...fields },
          update: fields,
          select: ADMIN_SHIFT_SELECT,
        }),
      );
      await tx.auditLog.create({ data: auditRow(audit(saved)) });
      return saved;
    });
  }

  updateShift(
    id: string,
    input: Omit<ShiftInput, 'pharmacyId'>,
    at: Date,
    audit: AuditFor<AdminShiftView>,
  ): Promise<AdminShiftView> {
    return this.prisma.$transaction(async (tx) => {
      const saved = toShift(
        await tx.pharmacyDutyDay.update({
          where: { id },
          data: { date: dateColumn(input.date), startsAt: input.startsAt, endsAt: input.endsAt, fetchedAt: at },
          select: ADMIN_SHIFT_SELECT,
        }),
      );
      await tx.auditLog.create({ data: auditRow(audit(saved)) });
      return saved;
    });
  }

  async deleteShift(id: string, at: Date, audit: AuditEntry): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.pharmacyDutyDay.delete({ where: { id } }),
      this.prisma.auditLog.create({ data: auditRow(audit) }),
    ]);
  }
}

import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { assertUnitAccess } from '../../authz/unit-scope';
import { hasAllUnitsAccess, Principal, unitFilter } from '../../authz/principal';
import { ApiError } from '../../common/api-error';
import { Clock } from '../../common/clock';
import { PrismaService } from '../../prisma/prisma.service';
import { validateBookingRules } from '../booking-rules';
import { isLocalDate } from '../local-time';
import { SlotGenerationService } from '../slot-generation.service';
import type { CreateServiceDto, CreateUnitDto, SlotTemplateDto, UpdateServiceDto, UpdateUnitDto } from './admin-appointments.dto';

/** Panel: units, services, weekly templates (CLAUDE.md §8.1 "Randevu yönetimi"). */
@Injectable()
export class AdminCatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly slots: SlotGenerationService,
    private readonly clock: Clock,
  ) {}

  listUnits(p: Principal) {
    const ids = unitFilter(p);
    return this.prisma.unit.findMany({
      where: ids === null ? {} : { id: { in: [...ids] } },
      orderBy: { name: 'asc' },
      include: { _count: { select: { services: true, staff: true } } },
    });
  }

  async createUnit(dto: CreateUnitDto) {
    return this.uniqueName(() =>
      this.prisma.unit.create({
        data: { ...dto, workingHours: (dto.workingHours ?? {}) as Prisma.InputJsonValue, sourceCheckedAt: dto.source ? this.clock.now() : null },
      }),
    );
  }

  async updateUnit(p: Principal, unitId: string, dto: UpdateUnitDto) {
    if (!hasAllUnitsAccess(p)) throw new ApiError('FORBIDDEN', HttpStatus.FORBIDDEN);
    await this.mustUnit(unitId);
    const { workingHours, ...rest } = dto;
    return this.uniqueName(() =>
      this.prisma.unit.update({
        where: { id: unitId },
        data: {
          ...rest,
          ...(workingHours ? { workingHours: workingHours as Prisma.InputJsonValue } : {}),
          ...(dto.source ? { sourceCheckedAt: this.clock.now() } : {}),
        },
      }),
    );
  }

  async listServices(p: Principal, unitId: string) {
    assertUnitAccess(p, unitId);
    return this.prisma.service.findMany({ where: { unitId }, orderBy: { name: 'asc' }, include: { templates: true } });
  }

  /** One service with its weekly templates (panel edit form, K-075). Other units' services are 404. */
  async getService(p: Principal, serviceId: string) {
    await this.mustService(p, serviceId);
    return this.prisma.service.findUniqueOrThrow({ where: { id: serviceId }, include: { templates: { orderBy: [{ weekday: 'asc' }, { startMinute: 'asc' }] } } });
  }

  async createService(p: Principal, unitId: string, dto: CreateServiceDto) {
    assertUnitAccess(p, unitId);
    await this.mustUnit(unitId);
    this.assertRules(dto.bookingRules);
    return this.uniqueName(() =>
      this.prisma.service.create({
        data: {
          unitId,
          name: dto.name,
          description: dto.description,
          requiredDocuments: dto.requiredDocuments ?? [],
          durationMinutes: dto.durationMinutes,
          requiresAppointment: dto.requiresAppointment ?? true,
          bookingRules: dto.bookingRules ?? {},
        },
      }),
      'SERVICE_NAME_TAKEN',
    );
  }

  async updateService(p: Principal, serviceId: string, dto: UpdateServiceDto) {
    await this.mustService(p, serviceId);
    this.assertRules(dto.bookingRules);
    return this.uniqueName(() =>
      this.prisma.service.update({
        where: { id: serviceId },
        data: { ...dto, ...(dto.bookingRules ? { bookingRules: dto.bookingRules } : {}) },
      }),
      'SERVICE_NAME_TAKEN',
    );
  }

  /** Replaces the weekly templates; already generated slots (and their bookings) stay as they are. */
  async replaceTemplates(p: Principal, serviceId: string, templates: SlotTemplateDto[]) {
    await this.mustService(p, serviceId);
    for (const t of templates) {
      const ok =
        t.startMinute < t.endMinute &&
        t.endMinute <= 1440 &&
        t.slotMinutes <= t.endMinute - t.startMinute &&
        isLocalDate(t.activeFrom) &&
        (!t.activeTo || (isLocalDate(t.activeTo) && t.activeTo >= t.activeFrom));
      if (!ok) throw new ApiError('INVALID_TEMPLATE', HttpStatus.BAD_REQUEST, { template: t });
    }
    await this.prisma.$transaction([
      this.prisma.slotTemplate.deleteMany({ where: { serviceId } }),
      this.prisma.slotTemplate.createMany({
        data: templates.map((t) => ({
          serviceId,
          weekday: t.weekday,
          startMinute: t.startMinute,
          endMinute: t.endMinute,
          slotMinutes: t.slotMinutes,
          capacity: t.capacity,
          activeFrom: new Date(`${t.activeFrom}T00:00:00Z`),
          activeTo: t.activeTo ? new Date(`${t.activeTo}T00:00:00Z`) : null,
        })),
      }),
    ]);
    return this.prisma.slotTemplate.findMany({ where: { serviceId }, orderBy: [{ weekday: 'asc' }, { startMinute: 'asc' }] });
  }

  async generate(p: Principal, serviceId: string, days?: number): Promise<{ created: number }> {
    await this.mustService(p, serviceId);
    return { created: await this.slots.generateForService(serviceId, days) };
  }

  async mustService(p: Principal, serviceId: string) {
    const s = await this.prisma.service.findUnique({ where: { id: serviceId }, select: { id: true, unitId: true } });
    assertUnitAccess(p, s?.unitId);
    return s!;
  }

  private assertRules(rules: Record<string, number> | undefined): void {
    if (!rules) return;
    const errors = validateBookingRules(rules);
    if (errors.length) throw new ApiError('INVALID_BOOKING_RULES', HttpStatus.BAD_REQUEST, { errors });
  }

  private async mustUnit(unitId: string): Promise<void> {
    if (!(await this.prisma.unit.count({ where: { id: unitId } }))) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
  }

  private async uniqueName<T>(fn: () => Promise<T>, code: 'UNIT_NAME_TAKEN' | 'SERVICE_NAME_TAKEN' = 'UNIT_NAME_TAKEN'): Promise<T> {
    try {
      return await fn();
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ApiError(code, HttpStatus.CONFLICT);
      }
      throw err;
    }
  }
}

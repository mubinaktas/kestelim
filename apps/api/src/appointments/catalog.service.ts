import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { PrismaService } from '../prisma/prisma.service';
import { parseBookingRules } from './booking-rules';
import { addDays, isLocalDate, localDateOf, localInstant } from './local-time';

export type SlotState = 'AVAILABLE' | 'FULL' | 'CLOSED' | 'PAST';

const MAX_RANGE_DAYS = 31;

/** Public, cacheable reads: units, services, slot availability (no login needed to look). */
@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  listUnits() {
    return this.prisma.unit.findMany({
      where: { active: true },
      select: { id: true, name: true, description: true, address: true, phone: true, lat: true, lng: true, workingHours: true },
      orderBy: { name: 'asc' },
    });
  }

  async listServices(unitId: string) {
    const unit = await this.prisma.unit.findFirst({ where: { id: unitId, active: true }, select: { id: true } });
    if (!unit) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    const rows = await this.prisma.service.findMany({ where: { unitId, active: true }, orderBy: { name: 'asc' } });
    return rows.map((s) => this.serviceView(s));
  }

  async getService(serviceId: string) {
    const s = await this.prisma.service.findFirst({
      where: { id: serviceId, active: true, unit: { active: true } },
      include: { unit: { select: { id: true, name: true, address: true, phone: true, lat: true, lng: true } } },
    });
    if (!s) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return { ...this.serviceView(s), unit: s.unit };
  }

  /** Slots of a service between two local dates (inclusive, at most 31 days). */
  async listSlots(serviceId: string, from?: string, to?: string) {
    const service = await this.prisma.service.findFirst({
      where: { id: serviceId, active: true, requiresAppointment: true, unit: { active: true } },
      select: { bookingRules: true },
    });
    if (!service) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    const now = this.clock.now();
    const rules = parseBookingRules(service.bookingRules);
    const start = from ?? localDateOf(now);
    const end = to ?? addDays(start, 13);
    if (!isLocalDate(start) || !isLocalDate(end) || end < start || end > addDays(start, MAX_RANGE_DAYS - 1)) {
      throw new ApiError('INVALID_DATE_RANGE', HttpStatus.BAD_REQUEST, { maxDays: MAX_RANGE_DAYS });
    }
    const bookableFrom = now.getTime() + rules.minLeadMinutes * 60_000;
    const bookableTo = now.getTime() + rules.bookAheadDays * 86_400_000;

    const slots = await this.prisma.appointmentSlot.findMany({
      where: { serviceId, startsAt: { gte: localInstant(start), lt: localInstant(addDays(end, 1)) } },
      orderBy: { startsAt: 'asc' },
    });
    return slots
      .filter((s) => s.startsAt.getTime() <= bookableTo)
      .map((s) => {
        const available = Math.max(s.capacity - s.bookedCount, 0);
        const state: SlotState =
          s.startsAt.getTime() < bookableFrom ? 'PAST' : s.status === 'CLOSED' ? 'CLOSED' : available === 0 ? 'FULL' : 'AVAILABLE';
        return {
          id: s.id,
          startsAt: s.startsAt.toISOString(),
          endsAt: s.endsAt.toISOString(),
          capacity: s.capacity,
          available: state === 'AVAILABLE' ? available : 0,
          state,
        };
      });
  }

  private serviceView(s: {
    id: string;
    unitId: string;
    name: string;
    description: string | null;
    requiredDocuments: string[];
    durationMinutes: number;
    requiresAppointment: boolean;
    bookingRules: unknown;
  }) {
    const rules = parseBookingRules(s.bookingRules);
    return {
      id: s.id,
      unitId: s.unitId,
      name: s.name,
      description: s.description,
      requiredDocuments: s.requiredDocuments,
      durationMinutes: s.durationMinutes,
      requiresAppointment: s.requiresAppointment,
      cancelMinMinutes: rules.cancelMinMinutes,
      bookAheadDays: rules.bookAheadDays,
    };
  }
}

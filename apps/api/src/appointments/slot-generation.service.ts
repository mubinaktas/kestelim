import { Injectable, Logger } from '@nestjs/common';
import { Clock } from '../common/clock';
import { PrismaService } from '../prisma/prisma.service';
import { AppointmentStore } from './appointment.store';
import { parseBookingRules } from './booking-rules';
import { addDays, localDateOf, localInstant } from './local-time';
import { generateSlots } from './slot-generator';

/**
 * Keeps every bookable service's slots generated up to its booking horizon (CLAUDE.md §6.3
 * "haftalık şablon → N hafta ilerisi"). Idempotent: existing slots are never modified, slots
 * inside slot_exceptions are not created.
 */
@Injectable()
export class SlotGenerationService {
  private readonly logger = new Logger(SlotGenerationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly store: AppointmentStore,
    private readonly clock: Clock,
  ) {}

  async generateAll(): Promise<number> {
    const services = await this.prisma.service.findMany({
      where: { active: true, requiresAppointment: true, unit: { active: true } },
      select: { id: true },
    });
    let total = 0;
    for (const s of services) total += await this.generateForService(s.id);
    if (total) this.logger.log(`Slot generation: ${total} new slots for ${services.length} services`);
    return total;
  }

  async generateForService(serviceId: string, days?: number): Promise<number> {
    const service = await this.prisma.service.findUnique({
      where: { id: serviceId },
      select: { id: true, unitId: true, bookingRules: true, templates: true },
    });
    if (!service || !service.templates.length) return 0;
    const from = localDateOf(this.clock.now());
    // `days` overrides the service's booking horizon (admin "generate N weeks").
    const to = addDays(from, days ?? parseBookingRules(service.bookingRules).bookAheadDays);
    const closed = await this.prisma.slotException.findMany({
      where: {
        unitId: service.unitId,
        OR: [{ serviceId: null }, { serviceId }],
        startsAt: { lt: localInstant(addDays(to, 1)) },
        endsAt: { gt: localInstant(from) },
      },
      select: { startsAt: true, endsAt: true },
    });
    const slots = generateSlots(
      service.templates.map((t) => ({
        weekday: t.weekday,
        startMinute: t.startMinute,
        endMinute: t.endMinute,
        slotMinutes: t.slotMinutes,
        capacity: t.capacity,
        activeFrom: t.activeFrom.toISOString().slice(0, 10),
        activeTo: t.activeTo ? t.activeTo.toISOString().slice(0, 10) : null,
      })),
      closed,
      from,
      to,
    );
    const now = this.clock.now().getTime();
    return this.store.insertSlots(
      service.id,
      slots.filter((s) => s.startsAt.getTime() > now),
    );
  }
}

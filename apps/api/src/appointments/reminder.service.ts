import { Injectable, Logger } from '@nestjs/common';
import { Clock } from '../common/clock';
import { PUSH_TR } from '../notifications/messages.tr';
import { UserNotifier } from '../notifications/user-notifier';
import { PrismaService } from '../prisma/prisma.service';

const HOUR_MS = 3_600_000;

interface Claimed {
  id: string;
  user_id: string;
  starts_at: Date;
  service_name: string;
}

/**
 * Appointment reminders, 1 day and 2 hours before (CLAUDE.md §6.3). Each reminder is *claimed*
 * with one UPDATE … RETURNING before it is sent, so two replicas (or a retry) never send it
 * twice. Users who turned reminders off are skipped (K-029); the app also schedules local
 * notifications as a fallback.
 */
@Injectable()
export class ReminderService {
  private readonly logger = new Logger(ReminderService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifier: UserNotifier,
    private readonly clock: Clock,
  ) {}

  async run(): Promise<{ day: number; hour: number }> {
    const now = this.clock.now();
    const in2h = new Date(now.getTime() + 2 * HOUR_MS);
    const in24h = new Date(now.getTime() + 24 * HOUR_MS);

    // Within 2 h: the "soon" reminder (and the day reminder is no longer useful).
    const hour = await this.prisma.$queryRaw<Claimed[]>`
      UPDATE appointments a SET reminder_hour_sent_at = ${now}, reminder_day_sent_at = COALESCE(a.reminder_day_sent_at, ${now})
      FROM appointment_slots s, services sv
      WHERE a.slot_id = s.id AND sv.id = a.service_id AND a.status = 'BOOKED' AND a.reminder_hour_sent_at IS NULL
        AND s.starts_at > ${now} AND s.starts_at <= ${in2h}
      RETURNING a.id, a.user_id, s.starts_at, sv.name AS service_name`;

    const day = await this.prisma.$queryRaw<Claimed[]>`
      UPDATE appointments a SET reminder_day_sent_at = ${now}
      FROM appointment_slots s, services sv
      WHERE a.slot_id = s.id AND sv.id = a.service_id AND a.status = 'BOOKED' AND a.reminder_day_sent_at IS NULL
        AND s.starts_at > ${in2h} AND s.starts_at <= ${in24h}
      RETURNING a.id, a.user_id, s.starts_at, sv.name AS service_name`;

    for (const r of hour) {
      await this.notifier.notify(
        [r.user_id],
        { ...PUSH_TR.appointmentReminderHour(r.service_name, r.starts_at), data: { type: 'appointment', id: r.id } },
        'appointmentReminders',
      );
    }
    for (const r of day) {
      await this.notifier.notify(
        [r.user_id],
        { ...PUSH_TR.appointmentReminderDay(r.service_name, r.starts_at), data: { type: 'appointment', id: r.id } },
        'appointmentReminders',
      );
    }
    if (day.length || hour.length) this.logger.log(`Reminders: day=${day.length} hour=${hour.length}`);
    return { day: day.length, hour: hour.length };
  }
}

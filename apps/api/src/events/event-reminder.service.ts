import { Injectable, Logger } from '@nestjs/common';
import { Clock } from '../common/clock';
import { PUSH_TR } from '../notifications/messages.tr';
import { UserNotifier } from '../notifications/user-notifier';
import { PrismaService } from '../prisma/prisma.service';

interface Claimed {
  event_id: string;
  user_id: string;
  title: string;
  starts_at: Date;
  venue_name: string;
}

/**
 * Sends due "Hatırlat" reminders (K-083). Each is claimed with one UPDATE … RETURNING, so two
 * replicas or a retry never send it twice. The citizen asked for this reminder themselves, so it
 * is not subject to the optional "events" topic (that topic is for district-wide event pushes).
 */
@Injectable()
export class EventReminderService {
  private readonly logger = new Logger(EventReminderService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifier: UserNotifier,
    private readonly clock: Clock,
  ) {}

  async run(): Promise<number> {
    const now = this.clock.now();
    const due = await this.prisma.$queryRaw<Claimed[]>`
      UPDATE event_reminders r SET sent_at = ${now}, updated_at = ${now}
      FROM events e
      WHERE r.event_id = e.id AND r.sent_at IS NULL AND r.remind_at <= ${now}
        AND e.starts_at > ${now} AND e.cancelled_at IS NULL AND e.deleted_at IS NULL AND e.published_at IS NOT NULL
      RETURNING r.event_id, r.user_id, e.title, e.starts_at, e.venue_name`;
    for (const r of due) {
      await this.notifier.notify(
        [r.user_id],
        { ...PUSH_TR.eventReminder(r.title, r.starts_at, r.venue_name), data: { type: 'event', id: r.event_id } },
        null,
      );
    }
    if (due.length) this.logger.log(`Event reminders sent: ${due.length}`);
    return due.length;
  }
}

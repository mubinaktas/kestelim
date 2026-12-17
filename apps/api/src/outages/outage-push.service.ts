import { Injectable, Logger } from '@nestjs/common';
import { Clock } from '../common/clock';
import { PUSH_TR } from '../notifications/messages.tr';
import { UserNotifier } from '../notifications/user-notifier';
import { PrismaService } from '../prisma/prisma.service';

interface Claimed {
  id: string;
  title: string;
  starts_at: Date;
  ends_at: Date | null;
  neighborhood_ids: string[];
}

/**
 * Sends requested outage pushes to people in the affected neighborhoods who turned on the
 * "Kesintiler" topic (K-029, K-086). Each outage is claimed with UPDATE … RETURNING first, so two
 * replicas never send it twice; a failed send is logged, not retried (no double alerts).
 * Bulk fan-out moves to the BullMQ queue (K-054) when that lands.
 */
@Injectable()
export class OutagePushService {
  private readonly logger = new Logger(OutagePushService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifier: UserNotifier,
    private readonly clock: Clock,
  ) {}

  async run(): Promise<number> {
    const now = this.clock.now();
    const claimed = await this.prisma.$queryRaw<Claimed[]>`
      UPDATE outages SET push_sent_at = ${now}, updated_at = ${now}
      WHERE push_requested_at IS NOT NULL AND push_sent_at IS NULL AND deleted_at IS NULL AND resolved_at IS NULL
      RETURNING id, title, starts_at, ends_at, neighborhood_ids`;
    for (const o of claimed) {
      const users = await this.prisma.user.findMany({
        where: {
          status: 'ACTIVE',
          role: 'CITIZEN',
          ...(o.neighborhood_ids.length ? { neighborhoodId: { in: o.neighborhood_ids } } : {}),
        },
        select: { id: true },
      });
      const sent = await this.notifier.notify(
        users.map((u) => u.id),
        { ...PUSH_TR.outage(o.title, o.starts_at, o.ends_at, o.starts_at > now), data: { type: 'outage', id: o.id } },
        'outages',
      );
      await this.prisma.outage.update({ where: { id: o.id }, data: { pushRecipients: sent } });
      this.logger.log(`Outage push ${o.id}: ${sent} device(s)`);
    }
    return claimed.length;
  }
}

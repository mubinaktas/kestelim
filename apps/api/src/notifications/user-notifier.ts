import { Injectable, Logger } from '@nestjs/common';
import { NotificationTopic, parseNotificationSettings } from '../account/notification-settings';
import { PrismaService } from '../prisma/prisma.service';
import { PushMessage, PushSender } from './push-sender';

/**
 * Sends a push to users' registered devices, honouring their notification settings
 * (docs/KARARLAR.md K-029). `topic: null` = a message about the user's own case that must
 * reach them (e.g. the unit cancelled their appointment) and is sent regardless of settings.
 * Failures are logged, never thrown: a push must not roll back the business change.
 */
@Injectable()
export class UserNotifier {
  private readonly logger = new Logger(UserNotifier.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushSender,
  ) {}

  async notify(userIds: string[], message: PushMessage, topic: NotificationTopic | null): Promise<number> {
    if (!userIds.length) return 0;
    try {
      const users = await this.prisma.user.findMany({
        where: { id: { in: [...new Set(userIds)] }, status: 'ACTIVE' },
        select: { id: true, notifPrefs: true, devices: { where: { fcmToken: { not: null } }, select: { fcmToken: true } } },
      });
      const tokens = users
        .filter((u) => topic === null || parseNotificationSettings(u.notifPrefs)[topic])
        .flatMap((u) => u.devices.map((d) => d.fcmToken as string));
      if (!tokens.length) return 0;
      const result = await this.push.send(tokens, message);
      if (result.invalidTokens.length) {
        await this.prisma.device.updateMany({ where: { fcmToken: { in: result.invalidTokens } }, data: { fcmToken: null } });
      }
      return result.sent;
    } catch (err) {
      this.logger.error(`Push failed (${message.data.type ?? 'unknown'}): ${err instanceof Error ? err.message : String(err)}`);
      return 0;
    }
  }
}

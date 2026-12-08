import { Global, Module } from '@nestjs/common';
import { LogPushSender, PushSender } from './push-sender';
import { UserNotifier } from './user-notifier';

@Global()
@Module({
  providers: [{ provide: PushSender, useClass: LogPushSender }, UserNotifier],
  exports: [PushSender, UserNotifier],
})
export class NotificationsModule {}

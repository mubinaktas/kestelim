import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { OutagePushService } from './outage-push.service';
import { AdminOutagesController, OutagesController } from './outages.controllers';
import { OutageJobs } from './outages.scheduler';
import { OutagesService } from './outages.service';

/** Outage notices (CLAUDE.md §6.7, docs/KARARLAR.md K-086). */
@Module({
  controllers: [OutagesController, AdminOutagesController],
  providers: [{ provide: Clock, useClass: SystemClock }, OutagesService, OutagePushService, OutageJobs],
})
export class OutagesModule {}

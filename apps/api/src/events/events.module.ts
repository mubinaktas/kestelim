import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { EventReminderService } from './event-reminder.service';
import { AdminEventsController, EventRemindersController, EventsController } from './events.controllers';
import { EventJobs } from './events.scheduler';
import { EventsService } from './events.service';

/** District events (CLAUDE.md §6.7, docs/KARARLAR.md K-083). Library events are K-037. */
@Module({
  controllers: [EventRemindersController, EventsController, AdminEventsController],
  providers: [{ provide: Clock, useClass: SystemClock }, EventsService, EventReminderService, EventJobs],
})
export class EventsModule {}

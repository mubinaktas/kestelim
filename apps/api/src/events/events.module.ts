import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock, SystemClock } from '../common/clock';
import { JobLock, PgAdvisoryJobLock } from '../common/job-lock';
import type { Env } from '../config/env';
import { EventReminderService } from './event-reminder.service';
import { AdminEventsController, EventRemindersController, EventsController } from './events.controllers';
import { EVENT_JOBS_ENABLED, EventJobsScheduler } from './events.scheduler';
import { EventsService } from './events.service';

/** District events (CLAUDE.md §6.7, docs/KARARLAR.md K-083). Library events are K-037. */
@Module({
  controllers: [EventRemindersController, EventsController, AdminEventsController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: JobLock, useClass: PgAdvisoryJobLock },
    {
      provide: EVENT_JOBS_ENABLED,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        config.get('JOBS_ENABLED', { infer: true }) && config.get('NODE_ENV', { infer: true }) !== 'test',
    },
    EventsService,
    EventReminderService,
    EventJobsScheduler,
  ],
})
export class EventsModule {}

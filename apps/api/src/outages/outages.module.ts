import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock, SystemClock } from '../common/clock';
import { JobLock, PgAdvisoryJobLock } from '../common/job-lock';
import type { Env } from '../config/env';
import { OutagePushService } from './outage-push.service';
import { AdminOutagesController, OutagesController } from './outages.controllers';
import { OUTAGE_JOBS_ENABLED, OutageJobsScheduler } from './outages.scheduler';
import { OutagesService } from './outages.service';

/** Outage notices (CLAUDE.md §6.7, docs/KARARLAR.md K-086). */
@Module({
  controllers: [OutagesController, AdminOutagesController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: JobLock, useClass: PgAdvisoryJobLock },
    {
      provide: OUTAGE_JOBS_ENABLED,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        config.get('JOBS_ENABLED', { infer: true }) && config.get('NODE_ENV', { infer: true }) !== 'test',
    },
    OutagesService,
    OutagePushService,
    OutageJobsScheduler,
  ],
})
export class OutagesModule {}

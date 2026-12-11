import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JobLock, PgAdvisoryJobLock } from '../common/job-lock';
import type { Env } from '../config/env';
import { JobExecutor } from './job-executor';
import { JobRegistry } from './job-registry';
import { JOBS_CONFIG, JobsConfig, JobsService } from './jobs.service';

/** Global: feature modules inject JobRegistry and register their recurring jobs (K-054). */
@Global()
@Module({
  providers: [
    { provide: JobLock, useClass: PgAdvisoryJobLock },
    {
      provide: JOBS_CONFIG,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): JobsConfig => ({
        enabled: config.get('JOBS_ENABLED', { infer: true }) && config.get('NODE_ENV', { infer: true }) !== 'test',
        redisUrl: config.get('REDIS_URL', { infer: true }),
        redisConnectTimeoutMs: 5000,
      }),
    },
    JobRegistry,
    JobExecutor,
    JobsService,
  ],
  exports: [JobRegistry, JobsService, JobLock],
})
export class JobsModule {}

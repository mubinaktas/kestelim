import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { Clock, SystemClock } from '../common/clock';
import { JobLock, PgAdvisoryJobLock } from '../common/job-lock';
import type { Env } from '../config/env';
import { AccountController } from './account.controller';
import { AccountRepository } from './account.repository';
import { AccountService } from './account.service';
import { PrismaAccountRepository } from './prisma/prisma-account.repository';
import { JOBS_ENABLED, RetentionScheduler } from './retention.scheduler';
import { RETENTION_CONFIG, RetentionConfig, RetentionService } from './retention.service';

@Module({
  imports: [AuthModule],
  controllers: [AccountController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: AccountRepository, useClass: PrismaAccountRepository },
    { provide: JobLock, useClass: PgAdvisoryJobLock },
    {
      provide: RETENTION_CONFIG,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): RetentionConfig => ({
        anonymizeAfterDays: config.get('ACCOUNT_ANONYMIZE_AFTER_DAYS', { infer: true }),
        otpRetentionHours: 24,
        batchSize: 200,
      }),
    },
    {
      provide: JOBS_ENABLED,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        config.get('JOBS_ENABLED', { infer: true }) && config.get('NODE_ENV', { infer: true }) !== 'test',
    },
    AccountService,
    RetentionService,
    RetentionScheduler,
  ],
  exports: [RetentionService],
})
export class AccountModule {}

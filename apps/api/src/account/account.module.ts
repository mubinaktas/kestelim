import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { Clock, SystemClock } from '../common/clock';
import type { Env } from '../config/env';
import { AccountController } from './account.controller';
import { AccountRepository } from './account.repository';
import { AccountService } from './account.service';
import { PrismaAccountRepository } from './prisma/prisma-account.repository';
import { DeletionJournalService } from './deletion-journal.service';
import { RetentionJobs } from './retention.jobs';
import { RETENTION_CONFIG, RetentionConfig, RetentionService } from './retention.service';

@Module({
  imports: [AuthModule],
  controllers: [AccountController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: AccountRepository, useClass: PrismaAccountRepository },
    {
      provide: RETENTION_CONFIG,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): RetentionConfig => ({
        anonymizeAfterDays: config.get('ACCOUNT_ANONYMIZE_AFTER_DAYS', { infer: true }),
        otpRetentionHours: 24,
        refreshTokenPurgeAfterDays: 30,
        batchSize: 200,
      }),
    },
    AccountService,
    DeletionJournalService,
    RetentionService,
    RetentionJobs,
  ],
  exports: [RetentionService, DeletionJournalService],
})
export class AccountModule {}

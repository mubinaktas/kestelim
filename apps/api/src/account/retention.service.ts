import { Inject, Injectable, Logger } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { Clock } from '../common/clock';
import { AccountRepository } from './account.repository';

export const RETENTION_CONFIG = Symbol('RETENTION_CONFIG');

export interface RetentionConfig {
  anonymizeAfterDays: number;
  otpRetentionHours: number;
  batchSize: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Data retention (CLAUDE.md §10.1): deleted accounts are anonymized after the grace period,
 * OTP rows are purged after 24 h. Idempotent; safe to run any number of times.
 */
@Injectable()
export class RetentionService {
  private readonly logger = new Logger(RetentionService.name);

  constructor(
    private readonly repo: AccountRepository,
    private readonly audit: AuditService,
    private readonly clock: Clock,
    @Inject(RETENTION_CONFIG) private readonly config: RetentionConfig,
  ) {}

  async run(): Promise<{ anonymized: number; otpPurged: number }> {
    const now = this.clock.now();
    const cutoff = new Date(now.getTime() - this.config.anonymizeAfterDays * DAY_MS);
    let anonymized = 0;
    for (;;) {
      const ids = await this.repo.findDueForAnonymization(cutoff, this.config.batchSize);
      for (const id of ids) {
        await this.repo.anonymize(id, now);
        await this.audit.record({ actorId: null, action: 'ACCOUNT_ANONYMIZED', entity: 'user', entityId: id });
        anonymized += 1;
      }
      if (ids.length < this.config.batchSize) break;
    }
    const otpPurged = await this.repo.purgeOtpRequests(new Date(now.getTime() - this.config.otpRetentionHours * 3600_000));
    if (anonymized || otpPurged) this.logger.log(`Retention run: anonymized=${anonymized} otpPurged=${otpPurged}`);
    return { anonymized, otpPurged };
  }
}

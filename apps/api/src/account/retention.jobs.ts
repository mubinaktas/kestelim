import { Injectable, OnModuleInit } from '@nestjs/common';
import { JobRegistry } from '../jobs/job-registry';
import { HOUR_MS, MINUTE_MS } from '../jobs/job.types';
import { DeletionJournalService } from './deletion-journal.service';
import { RetentionService } from './retention.service';

/** Hourly retention run: anonymize deleted accounts after the grace period, purge OTP rows (K-028). */
@Injectable()
export class RetentionJobs implements OnModuleInit {
  constructor(
    private readonly registry: JobRegistry,
    private readonly retention: RetentionService,
    private readonly journal: DeletionJournalService,
  ) {}

  onModuleInit(): void {
    this.registry.register({ name: 'retention', everyMs: HOUR_MS, firstRunAfterMs: MINUTE_MS, run: () => this.retention.run() });
    // KVKK deletion journal outside the database (K-114): writes what the immediate write missed, prunes > 40 days.
    this.registry.register({ name: 'deletion-journal', everyMs: HOUR_MS, firstRunAfterMs: 2 * MINUTE_MS, run: () => this.journal.sync() });
  }
}

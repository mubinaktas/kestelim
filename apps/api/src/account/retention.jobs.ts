import { Injectable, OnModuleInit } from '@nestjs/common';
import { JobRegistry } from '../jobs/job-registry';
import { HOUR_MS, MINUTE_MS } from '../jobs/job.types';
import { RetentionService } from './retention.service';

/** Hourly retention run: anonymize deleted accounts after the grace period, purge OTP rows (K-028). */
@Injectable()
export class RetentionJobs implements OnModuleInit {
  constructor(
    private readonly registry: JobRegistry,
    private readonly retention: RetentionService,
  ) {}

  onModuleInit(): void {
    this.registry.register({ name: 'retention', everyMs: HOUR_MS, firstRunAfterMs: MINUTE_MS, run: () => this.retention.run() });
  }
}

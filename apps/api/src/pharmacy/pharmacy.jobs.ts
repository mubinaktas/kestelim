import { Injectable, OnModuleInit } from '@nestjs/common';
import { JobRegistry } from '../jobs/job-registry';
import { HOUR_MS, MINUTE_MS } from '../jobs/job.types';
import { PharmacyIngestionService } from './pharmacy-ingestion.service';

/**
 * Duty-pharmacy update 4 times a day (CLAUDE.md §6.5: "günde 2-4 kez"). A no-op while
 * PHARMACY_SCRAPER_ENABLED is off (no written permission yet, K-018).
 */
@Injectable()
export class PharmacyJobs implements OnModuleInit {
  constructor(
    private readonly registry: JobRegistry,
    private readonly ingestion: PharmacyIngestionService,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      name: 'pharmacy-ingestion',
      everyMs: 6 * HOUR_MS,
      firstRunAfterMs: 2 * MINUTE_MS,
      run: () => this.ingestion.run(),
    });
  }
}

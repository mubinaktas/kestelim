import { Injectable, OnModuleInit } from '@nestjs/common';
import { JobRegistry } from '../../jobs/job-registry';
import { MINUTE_MS } from '../../jobs/job.types';
import { PushCampaignService } from './push-campaign.service';

/**
 * Picks up due and stalled campaigns every minute through the shared job registry (K-054).
 * Campaign claiming is row-locked (FOR UPDATE SKIP LOCKED) as well.
 */
@Injectable()
export class PushCampaignJobs implements OnModuleInit {
  constructor(
    private readonly registry: JobRegistry,
    private readonly campaigns: PushCampaignService,
  ) {}

  onModuleInit(): void {
    this.registry.register({ name: 'push-campaigns', everyMs: MINUTE_MS, run: () => this.campaigns.runDue() });
  }
}

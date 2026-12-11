import { Inject, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { PushCampaignService } from './push-campaign.service';

export const CAMPAIGN_JOBS_ENABLED = Symbol('CAMPAIGN_JOBS_ENABLED');
const INTERVAL_MS = 60_000;

/**
 * Picks up due and stalled campaigns every minute. Campaign claiming is row-locked
 * (FOR UPDATE SKIP LOCKED), so no advisory lock is needed. Moves to the BullMQ registry
 * once feat/jobs-bullmq (K-054) is on main.
 */
@Injectable()
export class PushCampaignScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(PushCampaignScheduler.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly campaigns: PushCampaignService,
    @Inject(CAMPAIGN_JOBS_ENABLED) private readonly enabled: boolean,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.enabled) return;
    this.timer = setInterval(() => {
      this.campaigns.runDue().catch((err: unknown) => {
        this.logger.error(`Push campaign run failed: ${err instanceof Error ? err.message : String(err)}`);
      });
    }, INTERVAL_MS);
    this.timer.unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }
}

import { Inject, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { JobLock } from '../common/job-lock';
import { OutagePushService } from './outage-push.service';

export const OUTAGE_JOBS_ENABLED = Symbol('OUTAGE_JOBS_ENABLED');
const INTERVAL_MS = 60_000;

/** Outage pushes every minute (in-process + advisory lock, K-028; moves to BullMQ with K-054). */
@Injectable()
export class OutageJobsScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(OutageJobsScheduler.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly push: OutagePushService,
    private readonly lock: JobLock,
    @Inject(OUTAGE_JOBS_ENABLED) private readonly enabled: boolean,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.enabled) return;
    this.timer = setInterval(() => void this.run(), INTERVAL_MS);
    this.timer.unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async run(): Promise<void> {
    try {
      await this.lock.runExclusive('outage-push', async () => {
        await this.push.run();
      });
    } catch (err) {
      this.logger.error(`Job outage-push failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}

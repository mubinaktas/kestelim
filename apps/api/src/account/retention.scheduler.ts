import { Inject, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { JobLock } from '../common/job-lock';
import { RetentionService } from './retention.service';

export const JOBS_ENABLED = Symbol('JOBS_ENABLED');
const HOUR_MS = 60 * 60 * 1000;

/**
 * Hourly retention run. In-process timer + DB advisory lock until the BullMQ scheduler lands
 * (docs/KARARLAR.md K-028); the job itself is idempotent, so moving it later is trivial.
 */
@Injectable()
export class RetentionScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(RetentionScheduler.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly retention: RetentionService,
    private readonly lock: JobLock,
    @Inject(JOBS_ENABLED) private readonly enabled: boolean,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.enabled) return;
    this.timer = setInterval(() => void this.tick(), HOUR_MS);
    this.timer.unref();
    setTimeout(() => void this.tick(), 60_000).unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async tick(): Promise<void> {
    try {
      await this.lock.runExclusive('retention', async () => {
        await this.retention.run();
      });
    } catch (err) {
      this.logger.error(`Retention run failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}

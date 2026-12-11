import { Inject, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { JobLock } from '../common/job-lock';
import { EventReminderService } from './event-reminder.service';

export const EVENT_JOBS_ENABLED = Symbol('EVENT_JOBS_ENABLED');
const INTERVAL_MS = 5 * 60_000;

/** Event reminders every 5 minutes (in-process + advisory lock, K-028; moves to BullMQ with K-054). */
@Injectable()
export class EventJobsScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(EventJobsScheduler.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly reminders: EventReminderService,
    private readonly lock: JobLock,
    @Inject(EVENT_JOBS_ENABLED) private readonly enabled: boolean,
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
      await this.lock.runExclusive('event-reminders', async () => {
        await this.reminders.run();
      });
    } catch (err) {
      this.logger.error(`Job event-reminders failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}

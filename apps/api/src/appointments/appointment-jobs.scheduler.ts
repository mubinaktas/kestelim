import { Inject, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { JobLock } from '../common/job-lock';
import { ReminderService } from './reminder.service';
import { SlotGenerationService } from './slot-generation.service';

export const APPOINTMENT_JOBS_ENABLED = Symbol('APPOINTMENT_JOBS_ENABLED');
const HOUR_MS = 3_600_000;
const REMINDER_INTERVAL_MS = 5 * 60_000;

/** Hourly slot generation and 5-minute reminder runs (in-process + advisory lock, K-028). */
@Injectable()
export class AppointmentJobsScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(AppointmentJobsScheduler.name);
  private readonly timers: NodeJS.Timeout[] = [];

  constructor(
    private readonly slots: SlotGenerationService,
    private readonly reminders: ReminderService,
    private readonly lock: JobLock,
    @Inject(APPOINTMENT_JOBS_ENABLED) private readonly enabled: boolean,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.enabled) return;
    const slotTimer = setInterval(() => void this.run('slot-generation', () => this.slots.generateAll()), HOUR_MS);
    slotTimer.unref();
    this.timers.push(slotTimer);
    setTimeout(() => void this.run('slot-generation', () => this.slots.generateAll()), 30_000).unref();
    const reminderTimer = setInterval(() => void this.run('appointment-reminders', () => this.reminders.run()), REMINDER_INTERVAL_MS);
    reminderTimer.unref();
    this.timers.push(reminderTimer);
  }

  onApplicationShutdown(): void {
    for (const t of this.timers) clearInterval(t);
  }

  private async run(name: string, job: () => Promise<unknown>): Promise<void> {
    try {
      await this.lock.runExclusive(name, async () => {
        await job();
      });
    } catch (err) {
      this.logger.error(`Job ${name} failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}

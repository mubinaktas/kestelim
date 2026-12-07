import { Inject, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { JobLock } from '../common/job-lock';
import { SlotGenerationService } from './slot-generation.service';

export const APPOINTMENT_JOBS_ENABLED = Symbol('APPOINTMENT_JOBS_ENABLED');
const HOUR_MS = 3_600_000;

/** Hourly slot generation (in-process + advisory lock, same pattern as retention — K-028). */
@Injectable()
export class AppointmentJobsScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(AppointmentJobsScheduler.name);
  private readonly timers: NodeJS.Timeout[] = [];

  constructor(
    private readonly slots: SlotGenerationService,
    private readonly lock: JobLock,
    @Inject(APPOINTMENT_JOBS_ENABLED) private readonly enabled: boolean,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.enabled) return;
    const slotTimer = setInterval(() => void this.run('slot-generation', () => this.slots.generateAll()), HOUR_MS);
    slotTimer.unref();
    this.timers.push(slotTimer);
    setTimeout(() => void this.run('slot-generation', () => this.slots.generateAll()), 30_000).unref();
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

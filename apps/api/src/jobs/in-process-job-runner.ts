import { Logger } from '@nestjs/common';
import { JobExecutor } from './job-executor';
import { JobRunner } from './job-runner';
import type { ScheduledJob } from './job.types';

/**
 * Timer per job inside the API process. Used when no Redis is configured (dev, small installs)
 * and as the fallback when Redis is unreachable at start; the DB lock still prevents double runs
 * across replicas.
 */
export class InProcessJobRunner extends JobRunner {
  readonly kind = 'in-process' as const;
  private readonly logger = new Logger('Jobs');
  private readonly timers: NodeJS.Timeout[] = [];

  constructor(private readonly executor: JobExecutor) {
    super();
  }

  start(jobs: ScheduledJob[]): Promise<void> {
    for (const job of jobs) {
      const interval = setInterval(() => void this.executor.execute(job), job.everyMs);
      interval.unref();
      this.timers.push(interval);
      const first = setTimeout(() => void this.executor.execute(job), job.firstRunAfterMs ?? job.everyMs);
      first.unref();
      this.timers.push(first);
    }
    this.logger.log(`In-process scheduler started: ${jobs.map((j) => j.name).join(', ') || '(no jobs)'}`);
    return Promise.resolve();
  }

  stop(): Promise<void> {
    for (const t of this.timers) clearTimeout(t);
    this.timers.length = 0;
    return Promise.resolve();
  }
}

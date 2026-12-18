import { Injectable, Logger, Optional } from '@nestjs/common';
import { JobLock } from '../common/job-lock';
import { MetricsService } from '../observability/metrics.service';
import type { ScheduledJob } from './job.types';

export type JobOutcome = 'done' | 'skipped-locked' | 'failed';

/**
 * Runs one job under the PostgreSQL advisory lock (K-028): whatever triggered it (BullMQ worker,
 * in-process timer, a script), only one replica executes a given job at a time.
 */
@Injectable()
export class JobExecutor {
  private readonly logger = new Logger('Jobs');

  constructor(
    private readonly lock: JobLock,
    @Optional() private readonly metrics?: MetricsService,
  ) {}

  async execute(job: ScheduledJob): Promise<JobOutcome> {
    const started = Date.now();
    const outcome = await this.run(job, started);
    this.metrics?.observeJob(job.name, outcome, (Date.now() - started) / 1000, new Date());
    return outcome;
  }

  private async run(job: ScheduledJob, started: number): Promise<JobOutcome> {
    try {
      const ran = await this.lock.runExclusive(job.name, async () => {
        await job.run();
      });
      if (!ran) return 'skipped-locked';
      this.logger.debug(`job=${job.name} done in ${Date.now() - started} ms`);
      return 'done';
    } catch (err) {
      this.logger.error({ msg: 'job failed', job: job.name, ms: Date.now() - started, error: err instanceof Error ? err.message : String(err) });
      return 'failed';
    }
  }
}

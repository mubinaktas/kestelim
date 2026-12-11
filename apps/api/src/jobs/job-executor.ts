import { Injectable, Logger } from '@nestjs/common';
import { JobLock } from '../common/job-lock';
import type { ScheduledJob } from './job.types';

export type JobOutcome = 'done' | 'skipped-locked' | 'failed';

/**
 * Runs one job under the PostgreSQL advisory lock (K-028): whatever triggered it (BullMQ worker,
 * in-process timer, a script), only one replica executes a given job at a time.
 */
@Injectable()
export class JobExecutor {
  private readonly logger = new Logger('Jobs');

  constructor(private readonly lock: JobLock) {}

  async execute(job: ScheduledJob): Promise<JobOutcome> {
    const started = Date.now();
    try {
      const ran = await this.lock.runExclusive(job.name, async () => {
        await job.run();
      });
      if (!ran) return 'skipped-locked';
      this.logger.debug(`job=${job.name} done in ${Date.now() - started} ms`);
      return 'done';
    } catch (err) {
      this.logger.error(`job=${job.name} failed after ${Date.now() - started} ms: ${err instanceof Error ? err.message : String(err)}`);
      return 'failed';
    }
  }
}

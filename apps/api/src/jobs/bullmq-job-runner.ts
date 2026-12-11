import { Logger } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { JobExecutor } from './job-executor';
import { JobRunner } from './job-runner';
import type { ScheduledJob } from './job.types';

export const JOBS_QUEUE = 'kestelim-jobs';

/**
 * BullMQ (CLAUDE.md §3.2): one job scheduler per registered job, so each interval fires once for
 * the whole cluster however many API replicas run; any replica's worker picks it up. The advisory
 * lock in JobExecutor stays as a second guard (a slow run never overlaps the next one).
 * Schedulers of jobs that are no longer registered are removed at start.
 */
export class BullMqJobRunner extends JobRunner {
  readonly kind = 'bullmq' as const;
  private readonly logger = new Logger('Jobs');
  private queue: Queue | null = null;
  private worker: Worker | null = null;

  constructor(
    private readonly connection: IORedis,
    private readonly executor: JobExecutor,
    private readonly opts: { prefix?: string; concurrency?: number } = {},
  ) {
    super();
  }

  async start(jobs: ScheduledJob[]): Promise<void> {
    const prefix = this.opts.prefix ?? 'kestelim';
    this.queue = new Queue(JOBS_QUEUE, { connection: this.connection, prefix });
    const wanted = new Set(jobs.map((j) => j.name));
    for (const existing of await this.queue.getJobSchedulers()) {
      if (existing.key && !wanted.has(existing.key)) await this.queue.removeJobScheduler(existing.key);
    }
    for (const job of jobs) {
      await this.queue.upsertJobScheduler(
        job.name,
        { every: job.everyMs },
        { name: job.name, opts: { attempts: 1, removeOnComplete: 100, removeOnFail: 500 } },
      );
    }
    const byName = new Map(jobs.map((j) => [j.name, j]));
    this.worker = new Worker(
      JOBS_QUEUE,
      async (bullJob) => {
        const job = byName.get(bullJob.name);
        if (!job) return 'unknown-job';
        const outcome = await this.executor.execute(job);
        if (outcome === 'failed') throw new Error(`job ${job.name} failed`);
        return outcome;
      },
      { connection: this.connection, prefix, concurrency: this.opts.concurrency ?? 4, autorun: true },
    );
    this.worker.on('error', (err) => this.logger.error(`BullMQ worker error: ${err.message}`));
    this.logger.log(`BullMQ scheduler started: ${jobs.map((j) => j.name).join(', ') || '(no jobs)'}`);
  }

  async stop(): Promise<void> {
    await this.worker?.close();
    await this.queue?.close();
    this.worker = null;
    this.queue = null;
  }
}

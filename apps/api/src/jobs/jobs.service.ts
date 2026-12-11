import { Inject, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import IORedis from 'ioredis';
import { BullMqJobRunner } from './bullmq-job-runner';
import { InProcessJobRunner } from './in-process-job-runner';
import { JobExecutor, JobOutcome } from './job-executor';
import { JobRegistry } from './job-registry';
import type { JobRunner } from './job-runner';

export const JOBS_CONFIG = Symbol('JOBS_CONFIG');

export interface JobsConfig {
  enabled: boolean;
  redisUrl?: string;
  /** How long to wait for Redis at start before falling back to in-process timers. */
  redisConnectTimeoutMs: number;
}

/**
 * Starts the scheduler once every module has registered its jobs. With REDIS_URL → BullMQ; without
 * it, or if Redis does not answer at start → in-process timers (CLAUDE.md §14: Redis down must
 * degrade gracefully). Either way each run takes the DB advisory lock.
 */
@Injectable()
export class JobsService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger('Jobs');
  private runner: JobRunner | null = null;
  private redis: IORedis | null = null;

  constructor(
    private readonly registry: JobRegistry,
    private readonly executor: JobExecutor,
    @Inject(JOBS_CONFIG) private readonly config: JobsConfig,
  ) {}

  get runnerKind(): JobRunner['kind'] | null {
    return this.runner?.kind ?? null;
  }

  async onApplicationBootstrap(): Promise<void> {
    if (!this.config.enabled) return;
    const jobs = this.registry.all();
    if (this.config.redisUrl) {
      const probe = new IORedis(this.config.redisUrl, { lazyConnect: true, maxRetriesPerRequest: 1, retryStrategy: () => null });
      probe.on('error', () => undefined);
      let reachable = false;
      try {
        await withTimeout(probe.connect().then(() => probe.ping()), this.config.redisConnectTimeoutMs);
        reachable = true;
      } catch (err) {
        this.logger.error(
          `Redis unavailable (${err instanceof Error ? err.message : String(err)}); falling back to in-process scheduling`,
        );
      } finally {
        probe.disconnect();
      }
      if (reachable) {
        const redis = new IORedis(this.config.redisUrl, { maxRetriesPerRequest: null });
        redis.on('error', (err) => this.logger.warn(`Redis: ${err.message}`));
        const runner = new BullMqJobRunner(redis, this.executor);
        await runner.start(jobs);
        this.redis = redis;
        this.runner = runner;
        return;
      }
    }
    const runner = new InProcessJobRunner(this.executor);
    await runner.start(jobs);
    this.runner = runner;
  }

  async onApplicationShutdown(): Promise<void> {
    await this.runner?.stop();
    if (this.redis) await this.redis.quit().catch(() => undefined);
  }

  /** Runs a job right now (scripts, tests, a future panel "run now" button). */
  runNow(name: string): Promise<JobOutcome> {
    const job = this.registry.get(name);
    if (!job) throw new Error(`Unknown job: ${name}`);
    return this.executor.execute(job);
  }
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e: unknown) => {
        clearTimeout(t);
        reject(e instanceof Error ? e : new Error(String(e)));
      },
    );
  });
}

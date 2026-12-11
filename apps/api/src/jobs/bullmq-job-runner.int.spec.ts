import IORedis from 'ioredis';
import { Queue } from 'bullmq';
import { InProcessJobLock } from '../common/job-lock';
import { BullMqJobRunner, JOBS_QUEUE } from './bullmq-job-runner';
import { JobExecutor } from './job-executor';

/**
 * Real Redis (set TEST_REDIS_URL, e.g. redis://localhost:6379). Skipped without it, like the
 * PostgreSQL suites without TEST_DATABASE_URL.
 */
const REDIS_URL = process.env.TEST_REDIS_URL;
const describeRedis: jest.Describe = REDIS_URL ? describe : describe.skip;

const waitFor = async (cond: () => boolean, ms = 8000) => {
  const end = Date.now() + ms;
  while (!cond()) {
    if (Date.now() > end) throw new Error('condition not met in time');
    await new Promise((r) => setTimeout(r, 50));
  }
};

describeRedis('BullMqJobRunner on real Redis', () => {
  const prefix = `kestelim-test-${process.pid}-${Date.now()}`;
  const connections: IORedis[] = [];
  const conn = () => {
    const c = new IORedis(REDIS_URL!, { maxRetriesPerRequest: null });
    connections.push(c);
    return c;
  };

  afterAll(async () => {
    const c = conn();
    const keys = await c.keys(`${prefix}:*`);
    if (keys.length) await c.del(...keys);
    await Promise.all(connections.map((x) => x.quit()));
  });

  it('two replicas share one schedule: each tick runs once in total, stale schedulers are removed', async () => {
    const runs: string[] = [];
    const job = { name: 'tick', everyMs: 1000, run: () => Promise.resolve(runs.push('tick')) };

    // An old job from a previous deploy that is no longer registered.
    const seed = new Queue(JOBS_QUEUE, { connection: conn(), prefix });
    await seed.upsertJobScheduler('removed-job', { every: 60_000 }, { name: 'removed-job' });

    const a = new BullMqJobRunner(conn(), new JobExecutor(new InProcessJobLock()), { prefix });
    const b = new BullMqJobRunner(conn(), new JobExecutor(new InProcessJobLock()), { prefix });
    await a.start([job]);
    await b.start([job]);

    const schedulers = (await seed.getJobSchedulers()).map((s) => s.key);
    expect(schedulers).toEqual(['tick']);

    await waitFor(() => runs.length >= 3);
    const started = Date.now();
    const before = runs.length;
    await new Promise((r) => setTimeout(r, 2500));
    // ~1 run per second for the whole cluster, not 2 (one per replica).
    expect(runs.length - before).toBeLessThanOrEqual(Math.ceil((Date.now() - started) / 1000) + 1);

    await a.stop();
    await b.stop();
    await seed.close();
  }, 20_000);

  it('JobsService uses BullMQ when Redis answers', async () => {
    const { JobsService } = await import('./jobs.service');
    const { JobRegistry } = await import('./job-registry');
    const registry = new JobRegistry();
    registry.register({ name: 'svc-job', everyMs: 60_000, run: () => Promise.resolve() });
    const svc = new JobsService(registry, new JobExecutor(new InProcessJobLock()), {
      enabled: true,
      redisUrl: REDIS_URL,
      redisConnectTimeoutMs: 3000,
    });
    await svc.onApplicationBootstrap();
    expect(svc.runnerKind).toBe('bullmq');
    await svc.onApplicationShutdown();
    const q = new Queue(JOBS_QUEUE, { connection: conn(), prefix: 'kestelim' });
    await q.removeJobScheduler('svc-job');
    await q.close();
  });
});

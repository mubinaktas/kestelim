import { InProcessJobLock } from '../common/job-lock';
import { InProcessJobRunner } from './in-process-job-runner';
import { JobExecutor } from './job-executor';
import { JobRegistry } from './job-registry';
import { JobsService } from './jobs.service';

const tick = (ms: number) => jest.advanceTimersByTimeAsync(ms);

describe('JobRegistry', () => {
  it('rejects duplicate names and silly intervals', () => {
    const r = new JobRegistry();
    r.register({ name: 'a', everyMs: 60_000, run: () => Promise.resolve() });
    expect(() => r.register({ name: 'a', everyMs: 60_000, run: () => Promise.resolve() })).toThrow(/Duplicate/);
    expect(() => r.register({ name: 'b', everyMs: 10, run: () => Promise.resolve() })).toThrow(/Invalid interval/);
    expect(r.all().map((j) => j.name)).toEqual(['a']);
  });
});

describe('JobExecutor', () => {
  it('reports done, skips a run while another holds the lock and contains failures', async () => {
    const lock = new InProcessJobLock();
    const executor = new JobExecutor(lock);
    let release!: () => void;
    const slow = executor.execute({ name: 'x', everyMs: 60_000, run: () => new Promise<void>((r) => (release = r)) });
    await expect(executor.execute({ name: 'x', everyMs: 60_000, run: () => Promise.resolve() })).resolves.toBe('skipped-locked');
    release();
    await expect(slow).resolves.toBe('done');
    await expect(
      executor.execute({ name: 'y', everyMs: 60_000, run: () => Promise.reject(new Error('boom')) }),
    ).resolves.toBe('failed');
  });
});

describe('InProcessJobRunner', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('runs first after the initial delay, then on every interval, and stops cleanly', async () => {
    const runs: number[] = [];
    const runner = new InProcessJobRunner(new JobExecutor(new InProcessJobLock()));
    await runner.start([{ name: 'j', everyMs: 60_000, firstRunAfterMs: 5_000, run: () => Promise.resolve(runs.push(Date.now())) }]);
    await tick(4_999);
    expect(runs).toHaveLength(0);
    await tick(1);
    expect(runs).toHaveLength(1);
    await tick(55_000); // t = 60 s: first interval tick
    expect(runs).toHaveLength(2);
    await tick(60_000); // t = 120 s
    expect(runs).toHaveLength(3);
    await runner.stop();
    await tick(600_000);
    expect(runs).toHaveLength(3);
  });
});

describe('JobsService', () => {
  it('does nothing when disabled and falls back to in-process when Redis does not answer', async () => {
    const registry = new JobRegistry();
    registry.register({ name: 'k', everyMs: 60_000, run: () => Promise.resolve() });
    const executor = new JobExecutor(new InProcessJobLock());

    const off = new JobsService(registry, executor, { enabled: false, redisConnectTimeoutMs: 100 });
    await off.onApplicationBootstrap();
    expect(off.runnerKind).toBeNull();

    // Nothing listens on port 1: connection is refused → in-process fallback.
    const svc = new JobsService(registry, executor, { enabled: true, redisUrl: 'redis://127.0.0.1:1', redisConnectTimeoutMs: 500 });
    await svc.onApplicationBootstrap();
    expect(svc.runnerKind).toBe('in-process');
    await expect(svc.runNow('k')).resolves.toBe('done');
    expect(() => svc.runNow('nope')).toThrow(/Unknown job/);
    await svc.onApplicationShutdown();
  });
});

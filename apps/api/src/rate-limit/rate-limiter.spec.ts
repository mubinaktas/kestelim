import type IORedis from 'ioredis';
import { FakeClock } from '../auth/testing/in-memory-repositories';
import { RateLimiter } from './rate-limiter';

const MIN = 60_000;

/** Stands in for ioredis: records keys and either counts like the Lua script or throws. */
function fakeRedis(opts: { fail?: boolean } = {}) {
  const counts = new Map<string, number>();
  const keys: string[] = [];
  const redis = {
    status: opts.fail ? 'end' : 'ready',
    eval: jest.fn((_script: string, _n: number, key: string, windowMs: string) => {
      keys.push(key);
      if (opts.fail) return Promise.reject(new Error('Connection is closed.'));
      const c = (counts.get(key) ?? 0) + 1;
      counts.set(key, c);
      return Promise.resolve([c, Number(windowMs)]);
    }),
    quit: jest.fn(() => Promise.resolve('OK')),
  };
  return { redis: redis as unknown as IORedis, keys, evalMock: redis.eval };
}

describe('RateLimiter (K-125)', () => {
  it('without Redis: in-process fixed window, limit per key, resets after the window', async () => {
    const clock = new FakeClock();
    const rl = new RateLimiter(null, clock, 'secret');
    expect(rl.shared).toBe(false);
    for (let i = 1; i <= 3; i++) expect(await rl.hit('s', 'a', 3, MIN)).toMatchObject({ allowed: true, count: i, backend: 'memory' });
    expect(await rl.hit('s', 'a', 3, MIN)).toMatchObject({ allowed: false, count: 4 });
    expect((await rl.hit('s', 'b', 3, MIN)).allowed).toBe(true); // other key
    expect((await rl.hit('other-scope', 'a', 3, MIN)).allowed).toBe(true); // other scope
    clock.advanceSeconds(61);
    expect(await rl.hit('s', 'a', 3, MIN)).toMatchObject({ allowed: true, count: 1 });
    expect(await rl.hitShared('s', 'a', 3, MIN)).toBeNull();
  });

  it('with Redis: shared decision, and keys never contain the phone number or IP', async () => {
    const { redis, keys } = fakeRedis();
    const rl = new RateLimiter(redis, new FakeClock(), 'secret');
    expect(rl.shared).toBe(true);
    await rl.hit('otp-phone', '+905321234567', 5, MIN);
    const d = await rl.hitShared('otp-ip', '203.0.113.9', 5, MIN);
    expect(d).toMatchObject({ allowed: true, count: 1, backend: 'redis', resetMs: MIN });
    expect(keys[0]).toMatch(/^kestelim:rl:otp-phone:[0-9a-f]{32}$/);
    expect(keys.join(' ')).not.toMatch(/905321234567|203\.0\.113\.9/);
    // Same id under another secret → another key (keys are not guessable without the secret).
    const other = fakeRedis();
    await new RateLimiter(other.redis, new FakeClock(), 'another-secret').hit('otp-phone', '+905321234567', 5, MIN);
    expect(other.keys[0]).not.toBe(keys[0]);
  });

  it('Redis failing: hitShared is null, hit falls back to the in-process window', async () => {
    const { redis, evalMock } = fakeRedis({ fail: true });
    const rl = new RateLimiter(redis, new FakeClock(), 'secret');
    expect(await rl.hitShared('s', 'a', 1, MIN)).toBeNull();
    expect(await rl.hit('s', 'a', 1, MIN)).toMatchObject({ allowed: true, backend: 'memory' });
    expect(await rl.hit('s', 'a', 1, MIN)).toMatchObject({ allowed: false, backend: 'memory' });
    expect(evalMock).toHaveBeenCalledTimes(3);
  });
});

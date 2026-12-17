import IORedis from 'ioredis';
import { OtpService } from '../auth/otp.service';
import { FakeClock, InMemoryOtpRepository, RecordingSmsProvider, TEST_AUTH_CONFIG } from '../auth/testing/in-memory-repositories';
import { SystemClock } from '../common/clock';
import { RateLimiter } from './rate-limiter';

/** Real Redis (TEST_REDIS_URL, e.g. redis://localhost:6379); skipped without it, like the BullMQ suite. */
const REDIS_URL = process.env.TEST_REDIS_URL;
const describeRedis: jest.Describe = REDIS_URL ? describe : describe.skip;

describeRedis('RateLimiter on real Redis (K-125)', () => {
  const clients: IORedis[] = [];
  const client = () => {
    const c = new IORedis(REDIS_URL!, { enableOfflineQueue: true, maxRetriesPerRequest: 1 });
    clients.push(c);
    return c;
  };
  // A fresh secret per run gives fresh keys: no clean-up of other runs' counters needed.
  const secret = `int-${process.pid}-${Date.now()}`;

  afterAll(async () => {
    await Promise.all(clients.map((c) => c.quit().catch(() => undefined)));
    clients.forEach((c) => c.disconnect());
  });

  it('is atomic: 200 concurrent hits from two "replicas" allow exactly the limit', async () => {
    const a = new RateLimiter(client(), new SystemClock(), secret);
    const b = new RateLimiter(client(), new SystemClock(), secret);
    const results = await Promise.all(
      Array.from({ length: 200 }, (_, i) => (i % 2 ? a : b).hit('otp-ip', '198.51.100.7', 20, 60_000)),
    );
    expect(results.every((r) => r.backend === 'redis')).toBe(true);
    expect(results.filter((r) => r.allowed)).toHaveLength(20);
    expect(Math.max(...results.map((r) => r.count))).toBe(200);
  });

  it('OTP: 50 concurrent requests for one number send exactly 5 SMS (K-006 overshoot closed)', async () => {
    const clock = new FakeClock();
    const sms = new RecordingSmsProvider();
    const otp = new OtpService(new InMemoryOtpRepository(clock), sms, clock, TEST_AUTH_CONFIG, new RateLimiter(client(), new SystemClock(), secret));
    const results = await Promise.allSettled(Array.from({ length: 50 }, (_, i) => otp.request('0532 555 00 11', `10.1.0.${i}`)));
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(TEST_AUTH_CONFIG.otpMaxPerPhonePerHour);
    expect(sms.sent).toHaveLength(TEST_AUTH_CONFIG.otpMaxPerPhonePerHour);
  });

  it('the window expires in Redis and the counter starts again', async () => {
    const rl = new RateLimiter(client(), new SystemClock(), secret);
    expect((await rl.hit('w', 'x', 1, 300)).allowed).toBe(true);
    const second = await rl.hit('w', 'x', 1, 300);
    expect(second.allowed).toBe(false);
    expect(second.resetMs).toBeGreaterThan(0);
    expect(second.resetMs).toBeLessThanOrEqual(300);
    await new Promise((r) => setTimeout(r, 400));
    expect(await rl.hit('w', 'x', 1, 300)).toMatchObject({ allowed: true, count: 1 });
  });

  it('an unreachable Redis falls back at once instead of waiting', async () => {
    const dead = new IORedis('redis://127.0.0.1:1', { enableOfflineQueue: false, maxRetriesPerRequest: 0, lazyConnect: true, retryStrategy: () => null });
    clients.push(dead);
    const rl = new RateLimiter(dead, new SystemClock(), secret);
    const started = Date.now();
    expect(await rl.hit('d', 'x', 5, 60_000)).toMatchObject({ allowed: true, backend: 'memory' });
    expect(Date.now() - started).toBeLessThan(1000);
  });
});

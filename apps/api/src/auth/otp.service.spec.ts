import { ApiError } from '../common/api-error';
import { RateLimiter } from '../rate-limit/rate-limiter';
import { OtpService } from './otp.service';
import {
  FakeClock,
  InMemoryOtpRepository,
  RecordingSmsProvider,
  TEST_AUTH_CONFIG,
} from './testing/in-memory-repositories';

const PHONE = '0532 123 45 67';
const E164 = '+905321234567';

function setup(overrides: Partial<typeof TEST_AUTH_CONFIG> = {}) {
  const clock = new FakeClock();
  const repo = new InMemoryOtpRepository(clock);
  const sms = new RecordingSmsProvider();
  const service = new OtpService(repo, sms, clock, { ...TEST_AUTH_CONFIG, ...overrides });
  return { clock, repo, sms, service };
}

async function expectCode(promise: Promise<unknown>, code: string): Promise<void> {
  await expect(promise).rejects.toBeInstanceOf(ApiError);
  await promise.catch((e: ApiError) => expect(e.code).toBe(code));
}

/** A 6-digit code guaranteed to differ from `code`. */
function wrong(code: string): string {
  return code === '000000' ? '111111' : '000000';
}

describe('OtpService', () => {
  describe('request', () => {
    it('sends a 6-digit code by SMS and stores only its hash', async () => {
      const { service, sms, repo } = setup();
      const res = await service.request(PHONE, '10.0.0.1');

      expect(res).toEqual({ phone: E164, expiresInSeconds: 300 });
      expect(sms.sent).toHaveLength(1);
      expect(sms.sent[0].to).toBe(E164);
      const code = sms.lastCode();
      expect(code).toMatch(/^\d{6}$/);
      expect(repo.rows).toHaveLength(1);
      expect(repo.rows[0].codeHash).not.toContain(code);
      expect(repo.rows[0].codeHash).toMatch(/^[0-9a-f]{64}$/);
    });

    it('rejects invalid phone numbers without sending SMS', async () => {
      const { service, sms } = setup();
      await expectCode(service.request('0224 123 45 67', null), 'PHONE_INVALID');
      expect(sms.sent).toHaveLength(0);
    });

    it('limits requests per phone per hour (5) and frees the window after an hour', async () => {
      const { service, clock } = setup();
      for (let i = 0; i < 5; i++) await service.request(PHONE, `10.0.0.${i}`);
      await expectCode(service.request(PHONE, '10.0.0.99'), 'OTP_RATE_LIMITED');

      clock.advanceSeconds(3601);
      await expect(service.request(PHONE, '10.0.0.99')).resolves.toBeDefined();
    });

    it('limits requests per IP per hour across different phones', async () => {
      const { service } = setup({ otpMaxPerIpPerHour: 3 });
      await service.request('05320000001', '1.2.3.4');
      await service.request('05320000002', '1.2.3.4');
      await service.request('05320000003', '1.2.3.4');
      await expectCode(service.request('05320000004', '1.2.3.4'), 'OTP_RATE_LIMITED');
      await expect(service.request('05320000004', '5.6.7.8')).resolves.toBeDefined();
    });

    it('uses the shared Redis counters when they answer (K-125), not the stored rows', async () => {
      const { clock, repo, sms } = setup();
      const hits: string[] = [];
      let n = 0;
      const limiter = {
        hitShared: (scope: string, id: string, limit: number) => {
          hits.push(`${scope}:${id}`);
          n += 1;
          // Phone counter reaches 6 on the third request (as if 5 came through other replicas).
          const count = scope === 'otp-phone' && n >= 5 ? 6 : 1;
          return Promise.resolve({ allowed: count <= limit, count, resetMs: 1000, backend: 'redis' as const });
        },
      } as unknown as RateLimiter;
      const shared = new OtpService(repo, sms, clock, TEST_AUTH_CONFIG, limiter);
      await shared.request(PHONE, '10.0.0.1');
      await shared.request(PHONE, '10.0.0.1');
      await expectCode(shared.request(PHONE, '10.0.0.1'), 'OTP_RATE_LIMITED');
      expect(hits.slice(0, 2)).toEqual([`otp-phone:${E164}`, 'otp-ip:10.0.0.1']);
      expect(sms.sent).toHaveLength(2);
    });

    it('falls back to the stored rows when Redis does not answer', async () => {
      const { clock, repo, sms } = setup();
      const limiter = { hitShared: () => Promise.resolve(null) } as unknown as RateLimiter;
      const fallback = new OtpService(repo, sms, clock, TEST_AUTH_CONFIG, limiter);
      for (let i = 0; i < 5; i++) await fallback.request(PHONE, `10.0.0.${i}`);
      await expectCode(fallback.request(PHONE, '10.0.0.99'), 'OTP_RATE_LIMITED');
    });

    it('reports SMS_UNAVAILABLE when the provider fails', async () => {
      const { service, sms } = setup();
      sms.fail = true;
      await expectCode(service.request(PHONE, null), 'SMS_UNAVAILABLE');
    });
  });

  describe('verify', () => {
    it('accepts the correct code once and returns the E.164 phone', async () => {
      const { service, sms } = setup();
      await service.request(PHONE, null);
      const code = sms.lastCode();

      await expect(service.verify('05321234567', code)).resolves.toBe(E164);
      // single use
      await expectCode(service.verify(PHONE, code), 'OTP_INVALID');
    });

    it('rejects an expired code (5 minutes)', async () => {
      const { service, sms, clock } = setup();
      await service.request(PHONE, null);
      const code = sms.lastCode();
      clock.advanceSeconds(300);
      await expectCode(service.verify(PHONE, code), 'OTP_EXPIRED');
    });

    it('still accepts the code just before expiry', async () => {
      const { service, sms, clock } = setup();
      await service.request(PHONE, null);
      const code = sms.lastCode();
      clock.advanceSeconds(299);
      await expect(service.verify(PHONE, code)).resolves.toBe(E164);
    });

    it('allows at most 5 attempts, then locks the code even if the right one is sent', async () => {
      const { service, sms } = setup();
      await service.request(PHONE, null);
      const code = sms.lastCode();

      for (let i = 1; i <= 4; i++) {
        await service.verify(PHONE, wrong(code)).catch((e: ApiError) => {
          expect(e.code).toBe('OTP_INVALID');
          expect(e.details).toEqual({ attemptsLeft: 5 - i });
        });
      }
      await expectCode(service.verify(PHONE, wrong(code)), 'OTP_TOO_MANY_ATTEMPTS');
      await expectCode(service.verify(PHONE, code), 'OTP_TOO_MANY_ATTEMPTS');
    });

    it('counts parallel wrong guesses atomically (no more than 5 checks)', async () => {
      const { service, sms, repo } = setup();
      await service.request(PHONE, null);
      const code = sms.lastCode();

      const results = await Promise.allSettled(Array.from({ length: 20 }, () => service.verify(PHONE, wrong(code))));
      expect(results.every((r) => r.status === 'rejected')).toBe(true);
      expect(repo.rows[0].attempts).toBe(5);
    });

    it('invalidates older codes when a new one is requested', async () => {
      const { service, sms } = setup();
      await service.request(PHONE, null);
      const first = sms.lastCode();
      await service.request(PHONE, null);
      const second = sms.lastCode();

      if (first !== second) await expectCode(service.verify(PHONE, first), 'OTP_INVALID');
      await expect(service.verify(PHONE, second)).resolves.toBe(E164);
    });

    it('rejects malformed codes and unknown phones', async () => {
      const { service } = setup();
      await expectCode(service.verify(PHONE, '12ab56'), 'OTP_INVALID');
      await expectCode(service.verify(PHONE, '123456'), 'OTP_INVALID');
      await expectCode(service.verify('not a phone', '123456'), 'PHONE_INVALID');
    });

    it('binds the code to the phone number (a code for A does not work for B)', async () => {
      const { service, sms } = setup();
      await service.request('05320000001', null);
      const codeA = sms.lastCode();
      await service.request('05320000002', null);
      await expectCode(service.verify('05320000002', codeA === sms.lastCode() ? wrong(codeA) : codeA), 'OTP_INVALID');
    });
  });
});

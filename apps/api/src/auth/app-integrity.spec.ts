import { ApiError } from '../common/api-error';
import { AppIntegrityGate, AppIntegrityVerifier, IntegrityCheck, IntegrityMode, IntegrityVerdict, integrityNonce, NoopAppIntegrityVerifier } from './app-integrity';

class FakeVerifier extends AppIntegrityVerifier {
  readonly provider = 'fake';
  readonly seen: IntegrityCheck[] = [];
  constructor(private readonly verdict: IntegrityVerdict | Error) {
    super();
  }
  verify(check: IntegrityCheck): Promise<IntegrityVerdict> {
    this.seen.push(check);
    return this.verdict instanceof Error ? Promise.reject(this.verdict) : Promise.resolve(this.verdict);
  }
}

const gate = (mode: IntegrityMode, verifier: AppIntegrityVerifier) => new AppIntegrityGate(verifier, mode);
const call = { phoneE164: '+905321234567', platform: 'ANDROID' as const, token: 'tok' };

describe('app integrity gate', () => {
  it('off: ignores the token, does not even call the verifier', async () => {
    const v = new FakeVerifier('INVALID');
    expect(await gate('off', v).check(call)).toBe('SKIPPED');
    expect(v.seen).toEqual([]);
  });

  it('monitor: verifies and reports, never blocks', async () => {
    expect(await gate('monitor', new FakeVerifier('INVALID')).check(call)).toBe('INVALID');
    expect(await gate('monitor', new FakeVerifier('VALID')).check(call)).toBe('VALID');
    expect(await gate('monitor', new FakeVerifier('VALID')).check({ phoneE164: call.phoneE164 })).toBe('MISSING');
    expect(await gate('monitor', new FakeVerifier(new Error('google 500'))).check(call)).toBe('UNAVAILABLE');
  });

  it('binds the attestation to the phone number', async () => {
    const v = new FakeVerifier('VALID');
    await gate('monitor', v).check(call);
    expect(v.seen[0]).toEqual({ platform: 'ANDROID', token: 'tok', nonce: integrityNonce('+905321234567') });
    expect(integrityNonce('+905321234567')).not.toBe(integrityNonce('+905321234568'));
  });

  it('enforce: only VALID passes; everything else is 403', async () => {
    expect(await gate('enforce', new FakeVerifier('VALID')).check(call)).toBe('VALID');
    for (const v of [new FakeVerifier('INVALID'), new FakeVerifier('UNAVAILABLE'), new FakeVerifier(new Error('x'))]) {
      await expect(gate('enforce', v).check(call)).rejects.toMatchObject({ code: 'APP_INTEGRITY_FAILED' });
    }
    await expect(gate('enforce', new FakeVerifier('VALID')).check({ phoneE164: call.phoneE164 })).rejects.toBeInstanceOf(ApiError);
  });

  it('enforce without a real verifier refuses to start; the other modes start', () => {
    expect(() => gate('enforce', new NoopAppIntegrityVerifier()).onModuleInit()).toThrow(/needs an AppIntegrityVerifier/);
    expect(() => gate('monitor', new NoopAppIntegrityVerifier()).onModuleInit()).not.toThrow();
    expect(() => gate('off', new NoopAppIntegrityVerifier()).onModuleInit()).not.toThrow();
    expect(() => gate('enforce', new FakeVerifier('VALID')).onModuleInit()).not.toThrow();
  });
});

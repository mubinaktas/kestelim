import { RateLimiter } from '../rate-limit/rate-limiter';
import { JwtService } from '@nestjs/jwt';
import { InMemoryAuditRepository } from '../audit/audit.repository';
import { AuditService } from '../audit/audit.service';
import type { AccessTokenClaims } from '../auth/auth.types';
import {
  FakeClock,
  InMemoryRefreshTokenRepository,
  InMemoryUserRepository,
  TEST_AUTH_CONFIG,
} from '../auth/testing/in-memory-repositories';
import { TokenService } from '../auth/token.service';
import { ApiError } from '../common/api-error';
import { PasswordHasher } from './password-hasher';
import { SecretBox } from './secret-box';
import { StaffAuthConfig, StaffAuthService } from './staff-auth.service';
import { InMemoryStaffCredentialRepository } from './testing/in-memory-staff-credential.repository';
import { timeStep, totpAt } from './totp';

const KEY = 'unit-totp-key-unit-totp-key-unit-totp-01';
const CONFIG: StaffAuthConfig = {
  totpEncryptionKey: KEY,
  totpIssuer: 'KESTELIM Panel',
  maxFailedAttempts: 5,
  lockMinutes: 15,
  loginsPerIpPer15Min: 1000,
  recoveryCodeCount: 10,
};
const EMAIL = 'personel@example.org';
const PASSWORD = 'Masa-Lamba-Kalem-42'; // gitleaks:allow (test fixture)
const NEW_PASSWORD = 'Yeni-Uzun-Parola-99'; // gitleaks:allow (test fixture)
const META = { ip: '10.0.0.1', userAgent: 'jest' };

async function setup(config: Partial<StaffAuthConfig> = {}) {
  const clock = new FakeClock(new Date('2026-12-07T09:00:00Z'));
  const jwt = new JwtService({ secret: 'unit-jwt-secret-unit-jwt-secret-unit-01', signOptions: { issuer: 'kestelim-api' } });
  const refresh = new InMemoryRefreshTokenRepository(clock);
  const tokens = new TokenService(jwt, refresh, new InMemoryUserRepository(), clock, TEST_AUTH_CONFIG);
  const repo = new InMemoryStaffCredentialRepository();
  const audit = new InMemoryAuditRepository();
  const service = new StaffAuthService(
    repo,
    new PasswordHasher({ memoryCost: 1024, timeCost: 1, parallelism: 1 }),
    tokens,
    jwt,
    new AuditService(audit),
    clock,
    { ...CONFIG, ...config },
    new RateLimiter(null, clock, 'unit-rate-limit-secret'),
  );
  const { userId } = await service.createStaff({ email: EMAIL, fullName: 'Deneme Personel', role: 'STAFF', password: PASSWORD, unitIds: ['u1'] });
  const code = (secret: string, offsetSteps = 0) => totpAt(secret, timeStep(clock.now()) + offsetSteps);
  return { clock, jwt, repo, audit, service, userId, refresh, code };
}

/** Runs first login (password → setup → activate) and returns the secret + session. */
async function enroll(s: Awaited<ReturnType<typeof setup>>) {
  const step = await s.service.login(EMAIL, PASSWORD, META);
  const { secret } = await s.service.beginTotpSetup(step.challengeToken);
  const session = await s.service.activateTotp(step.challengeToken, s.code(secret), META);
  return { secret, session };
}

async function expectCode(promise: Promise<unknown>, code: string): Promise<ApiError> {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(ApiError);
  expect((err as ApiError).code).toBe(code);
  return err as ApiError;
}

describe('StaffAuthService (password + mandatory TOTP)', () => {
  it('stores the password as argon2id and the TOTP secret encrypted', async () => {
    const s = await setup();
    expect(s.repo.rows[0].passwordHash).toMatch(/^\$argon2id\$/);
    const { secret } = await enroll(s);
    expect(s.repo.rows[0].totpSecretEnc).not.toContain(secret);
    expect(new SecretBox(KEY).open(s.repo.rows[0].totpSecretEnc ?? '')).toBe(secret);
  });

  it('first login forces TOTP setup and returns 10 one-time recovery codes with a staff session', async () => {
    const s = await setup();
    const step = await s.service.login(' Personel@Example.org ', PASSWORD, META);
    expect(step.next).toBe('TOTP_SETUP');

    const { secret, otpauthUrl } = await s.service.beginTotpSetup(step.challengeToken);
    expect(otpauthUrl).toContain(`secret=${secret}`);
    await expectCode(s.service.activateTotp(step.challengeToken, '000000' === s.code(secret) ? '111111' : '000000', META), 'TOTP_INVALID');

    const session = await s.service.activateTotp(step.challengeToken, s.code(secret), META);
    expect(session.recoveryCodes).toHaveLength(10);
    expect(new Set(session.recoveryCodes).size).toBe(10);
    const claims = await s.jwt.verifyAsync<AccessTokenClaims & { exp: number; iat: number }>(session.accessToken);
    expect(claims).toMatchObject({ sub: s.userId, role: 'STAFF', typ: 'staff' });
    expect(claims.exp - claims.iat).toBe(600);
    expect(s.refresh.rows.at(-1)?.audience).toBe('STAFF');
    expect(s.audit.entries.map((e) => e.action)).toEqual(
      expect.arrayContaining(['STAFF_TOTP_ENABLED', 'STAFF_LOGIN_SUCCEEDED']),
    );
  });

  it('a setup challenge cannot skip TOTP and cannot be reused after activation', async () => {
    const s = await setup();
    const step = await s.service.login(EMAIL, PASSWORD, META);
    await expectCode(s.service.verifySecondFactor(step.challengeToken, { code: '123456' }, META), 'CHALLENGE_INVALID');
    const { secret } = await s.service.beginTotpSetup(step.challengeToken);
    await s.service.activateTotp(step.challengeToken, s.code(secret), META);
    await expectCode(s.service.beginTotpSetup(step.challengeToken), 'TOTP_ALREADY_ENABLED');
  });

  it('later logins need the current code; a code works only once', async () => {
    const s = await setup();
    const { secret } = await enroll(s);
    s.clock.advanceSeconds(60);

    const step = await s.service.login(EMAIL, PASSWORD, META);
    expect(step.next).toBe('TOTP_VERIFY');
    const code = s.code(secret);
    const session = await s.service.verifySecondFactor(step.challengeToken, { code }, META);
    expect(session.accessToken).toBeTruthy();

    const again = await s.service.login(EMAIL, PASSWORD, META);
    await expectCode(s.service.verifySecondFactor(again.challengeToken, { code }, META), 'TOTP_INVALID');
  });

  it('a recovery code works exactly once and reports how many are left', async () => {
    const s = await setup();
    const { session } = await enroll(s);
    const rc = session.recoveryCodes[0];

    const step = await s.service.login(EMAIL, PASSWORD, META);
    const res = await s.service.verifySecondFactor(step.challengeToken, { recoveryCode: rc.toUpperCase() }, META);
    expect(res.recoveryCodesLeft).toBe(9);

    const step2 = await s.service.login(EMAIL, PASSWORD, META);
    await expectCode(s.service.verifySecondFactor(step2.challengeToken, { recoveryCode: rc }, META), 'TOTP_INVALID');
  });

  it('wrong passwords give one generic error; the 5th failure locks the account for 15 minutes', async () => {
    const s = await setup();
    await expectCode(s.service.login('nobody@example.org', PASSWORD, META), 'INVALID_CREDENTIALS');
    for (let i = 0; i < 5; i++) await expectCode(s.service.login(EMAIL, 'Yanlis-Parola-123', META), 'INVALID_CREDENTIALS');

    const locked = await expectCode(s.service.login(EMAIL, PASSWORD, META), 'STAFF_ACCOUNT_LOCKED');
    expect(locked.getStatus()).toBe(423);
    expect(s.audit.entries.map((e) => e.action)).toContain('STAFF_ACCOUNT_LOCKED');

    s.clock.advanceSeconds(15 * 60);
    await expect(s.service.login(EMAIL, PASSWORD, META)).resolves.toMatchObject({ next: 'TOTP_SETUP' });
  });

  it('wrong TOTP codes count toward the same lockout', async () => {
    const s = await setup();
    const { secret } = await enroll(s);
    for (let i = 0; i < 5; i++) {
      const step = await s.service.login(EMAIL, PASSWORD, META).catch(() => null);
      if (!step) break;
      const wrong = s.code(secret) === '000000' ? '111111' : '000000';
      await s.service.verifySecondFactor(step.challengeToken, { code: wrong }, META).catch(() => undefined);
    }
    await expectCode(s.service.login(EMAIL, PASSWORD, META), 'STAFF_ACCOUNT_LOCKED');
  });

  it('challenges expire after 5 minutes and cannot be used as access tokens', async () => {
    const s = await setup();
    const { secret } = await enroll(s);
    const step = await s.service.login(EMAIL, PASSWORD, META);
    const decoded = await s.jwt.verifyAsync<{ sub: string; typ: string; stage: string; pca: number; exp: number; iat: number }>(
      step.challengeToken,
    );
    const { exp, iat } = decoded;
    const claims = { sub: decoded.sub, typ: decoded.typ, stage: decoded.stage, pca: decoded.pca };
    expect(claims.typ).toBe('staff_challenge');
    expect(exp - iat).toBe(300);

    // An expired challenge is rejected.
    const expired = await s.jwt.signAsync(claims, { expiresIn: -1 });
    await expectCode(s.service.verifySecondFactor(expired, { code: s.code(secret) }, META), 'CHALLENGE_INVALID');
  });

  it('suspended staff or a role turned CITIZEN cannot log in', async () => {
    const s = await setup();
    s.repo.rows[0].user.status = 'SUSPENDED';
    await expectCode(s.service.login(EMAIL, PASSWORD, META), 'INVALID_CREDENTIALS');
    s.repo.rows[0].user.status = 'ACTIVE';
    s.repo.rows[0].user.role = 'CITIZEN';
    await expectCode(s.service.login(EMAIL, PASSWORD, META), 'INVALID_CREDENTIALS');
  });

  it('password change: policy enforced, all panel sessions revoked, open challenges dead', async () => {
    const s = await setup();
    await enroll(s);
    const pending = await s.service.login(EMAIL, PASSWORD, META);

    await expectCode(s.service.changePassword(s.userId, 'yanlış', NEW_PASSWORD, META), 'INVALID_CREDENTIALS');
    const weak = await expectCode(s.service.changePassword(s.userId, PASSWORD, 'kisa', META), 'PASSWORD_POLICY');
    expect(weak.details).toMatchObject({ violations: expect.arrayContaining(['TOO_SHORT']) as unknown });
    await expectCode(s.service.changePassword(s.userId, PASSWORD, PASSWORD, META), 'PASSWORD_POLICY');

    s.clock.advanceSeconds(1);
    await s.service.changePassword(s.userId, PASSWORD, NEW_PASSWORD, META);
    expect(s.refresh.rows.filter((r) => r.audience === 'STAFF' && !r.revokedAt)).toHaveLength(0);
    await expectCode(s.service.verifySecondFactor(pending.challengeToken, { code: '123456' }, META), 'CHALLENGE_INVALID');
    await expect(s.service.login(EMAIL, NEW_PASSWORD, META)).resolves.toBeDefined();
  });

  it('staff refresh tokens only rotate on the staff endpoint (and citizen ones only on theirs)', async () => {
    const s = await setup();
    const { session } = await enroll(s);
    const tokens = new TokenService(s.jwt, s.refresh, new InMemoryUserRepository(), s.clock, TEST_AUTH_CONFIG);
    await expectCode(tokens.rotate(session.refreshToken, 'CITIZEN'), 'REFRESH_INVALID');
  });

  it('createStaff refuses weak passwords, duplicates and non-staff roles', async () => {
    const s = await setup();
    await expectCode(s.service.createStaff({ email: 'x@example.org', fullName: 'X Y', role: 'STAFF', password: 'zayif' }), 'PASSWORD_POLICY');
    await expectCode(s.service.createStaff({ email: EMAIL.toUpperCase(), fullName: 'X Y', role: 'STAFF', password: PASSWORD }), 'EMAIL_TAKEN');
    await expectCode(s.service.createStaff({ email: 'c@example.org', fullName: 'X Y', role: 'CITIZEN', password: PASSWORD }), 'VALIDATION_FAILED');
  });

  it('regenerating recovery codes needs a fresh TOTP code and replaces the old ones', async () => {
    const s = await setup();
    const { secret, session } = await enroll(s);
    s.clock.advanceSeconds(30);
    const { recoveryCodes } = await s.service.regenerateRecoveryCodes(s.userId, s.code(secret), META);
    expect(recoveryCodes).toHaveLength(10);
    const step = await s.service.login(EMAIL, PASSWORD, META);
    await expectCode(s.service.verifySecondFactor(step.challengeToken, { recoveryCode: session.recoveryCodes[0] }, META), 'TOTP_INVALID');
  });

  it('a lock stops TOTP setup/activation, password change and recovery-code regeneration too (K-170)', async () => {
    // Setup stage: brute-forcing the first code is stopped once the account locks.
    const a = await setup();
    const step = await a.service.login(EMAIL, PASSWORD, META);
    const { secret } = await a.service.beginTotpSetup(step.challengeToken);
    const wrong = a.code(secret) === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) await expectCode(a.service.activateTotp(step.challengeToken, wrong, META), 'TOTP_INVALID');
    await expectCode(a.service.activateTotp(step.challengeToken, a.code(secret), META), 'STAFF_ACCOUNT_LOCKED');
    await expectCode(a.service.beginTotpSetup(step.challengeToken), 'STAFF_ACCOUNT_LOCKED');

    // Signed in: a stolen access token cannot be used to guess the password or the TOTP code without limit.
    const b = await setup();
    const enrolled = await enroll(b);
    for (let i = 0; i < 5; i++) await expectCode(b.service.changePassword(b.userId, 'Yanlis-Parola-123', NEW_PASSWORD, META), 'INVALID_CREDENTIALS');
    await expectCode(b.service.changePassword(b.userId, PASSWORD, NEW_PASSWORD, META), 'STAFF_ACCOUNT_LOCKED');
    b.clock.advanceSeconds(30);
    await expectCode(b.service.regenerateRecoveryCodes(b.userId, b.code(enrolled.secret), META), 'STAFF_ACCOUNT_LOCKED');

    b.clock.advanceSeconds(15 * 60);
    await expect(b.service.regenerateRecoveryCodes(b.userId, b.code(enrolled.secret), META)).resolves.toHaveProperty('recoveryCodes');
  });

  it('per-IP limiter answers 429 RATE_LIMITED', async () => {
    const s = await setup({ loginsPerIpPer15Min: 2 });
    await s.service.login(EMAIL, PASSWORD, META);
    await s.service.login(EMAIL, PASSWORD, META);
    await expectCode(s.service.login(EMAIL, PASSWORD, META), 'RATE_LIMITED');
    await expect(s.service.login(EMAIL, PASSWORD, { ...META, ip: '10.0.0.2' })).resolves.toBeDefined();
  });
});

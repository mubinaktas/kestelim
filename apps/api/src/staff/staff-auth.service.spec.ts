import { JwtService } from '@nestjs/jwt';
import { randomBytes } from 'node:crypto';
import { AccessTokenClaims } from '../auth/auth.types';
import {
  FakeClock,
  InMemoryRefreshTokenRepository,
  InMemoryUserRepository,
  TEST_AUTH_CONFIG,
} from '../auth/testing/in-memory-repositories';
import { TokenService } from '../auth/token.service';
import { InMemoryAuditLogRepository } from '../audit/testing/in-memory-audit-log.repository';
import { ApiError } from '../common/api-error';
import { SecretBox } from '../common/secret-box';
import { PasswordHasher } from './security/password-hasher';
import { base32Decode, hotp, timeStep } from './security/totp';
import { StaffAuthService } from './staff-auth.service';
import { InMemoryStaffCredentialRepository } from './testing/in-memory-staff-credential.repository';
import { DEFAULT_STAFF_AUTH_CONFIG } from './staff.types';

const PASSWORD = 'kestel dağları sabah sisli';
const META = { ip: '203.0.113.7', userAgent: 'jest' };
const FAST_SCRYPT = { N: 2 ** 10, r: 8, p: 1 };

function setup() {
  const clock = new FakeClock(new Date('2026-12-08T09:00:00.000Z'));
  const users = new InMemoryUserRepository();
  const refreshTokens = new InMemoryRefreshTokenRepository(clock);
  const jwt = new JwtService({ secret: 'test-jwt-secret-test-jwt-secret-000003' });
  const tokens = new TokenService(jwt, refreshTokens, users, clock, TEST_AUTH_CONFIG);
  const mfaJwt = new JwtService({ secret: 'test-mfa-secret-test-mfa-secret-000003' });
  const credentials = new InMemoryStaffCredentialRepository(users);
  const audit = new InMemoryAuditLogRepository();
  const service = new StaffAuthService(
    credentials,
    users,
    tokens,
    mfaJwt,
    new PasswordHasher(FAST_SCRYPT),
    new SecretBox(randomBytes(32).toString('base64')),
    audit,
    clock,
    DEFAULT_STAFF_AUTH_CONFIG,
  );
  const codeFor = (secret: string) => hotp(base32Decode(secret), timeStep(clock.now()));
  return { clock, users, refreshTokens, jwt, tokens, mfaJwt, credentials, audit, service, codeFor };
}

type Ctx = ReturnType<typeof setup>;

/** Invites and fully enrols an editor; the clock then moves to the next TOTP step. */
async function enrolled(ctx: Ctx, email = 'editor@example.test') {
  const invitation = await ctx.service.invite(
    { email, fullName: '[ÖRNEK] Editör', role: 'CONTENT_EDITOR' },
    { actorId: null },
  );
  const { secret } = await ctx.service.startEnrollment(invitation.enrollToken);
  const result = await ctx.service.completeEnrollment(invitation.enrollToken, PASSWORD, ctx.codeFor(secret), META);
  ctx.clock.advanceSeconds(30);
  return { invitation, secret, result };
}

async function login(ctx: Ctx, secret: string, email = 'editor@example.test') {
  const { mfaToken } = await ctx.service.login(email, PASSWORD, META);
  return ctx.service.verifyCode(mfaToken, ctx.codeFor(secret), META);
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

describe('StaffAuthService — enrolment', () => {
  it('invites, pairs an authenticator, sets the password and signs in with a staff session', async () => {
    const ctx = setup();
    const invitation = await ctx.service.invite(
      { email: '  Editor@Example.TEST ', fullName: '[ÖRNEK] Editör', role: 'CONTENT_EDITOR' },
      { actorId: null },
    );
    expect(invitation).toMatchObject({ email: 'editor@example.test', created: true });
    expect(ctx.credentials.rows[0].enrollTokenHash).not.toBe(invitation.enrollToken);

    const start = await ctx.service.startEnrollment(invitation.enrollToken);
    expect(start.otpauthUri).toContain('otpauth://totp/KESTELIM%3Aeditor%40example.test');
    expect(ctx.credentials.rows[0].totpSecretEnc).not.toContain(start.secret);

    const result = await ctx.service.completeEnrollment(invitation.enrollToken, PASSWORD, ctx.codeFor(start.secret), META);
    expect(result.staff).toMatchObject({ email: 'editor@example.test', role: 'CONTENT_EDITOR' });
    const claims = await ctx.jwt.verifyAsync<AccessTokenClaims>(result.accessToken);
    expect(claims).toMatchObject({ sub: invitation.userId, role: 'CONTENT_EDITOR', scp: 'staff' });
    expect(ctx.refreshTokens.rows[0].scope).toBe('STAFF');
    expect(ctx.audit.actions()).toEqual(['STAFF_INVITED', 'STAFF_ENROLLED']);
    expect(JSON.stringify(ctx.audit.rows)).not.toContain(PASSWORD);

    // The link works once.
    await expectCode(ctx.service.startEnrollment(invitation.enrollToken), 'STAFF_ENROLL_INVALID');
  });

  it('rejects unknown and expired enrolment links', async () => {
    const ctx = setup();
    await expectCode(ctx.service.startEnrollment('x'.repeat(43)), 'STAFF_ENROLL_INVALID');
    const invitation = await ctx.service.invite(
      { email: 'a@example.test', fullName: 'A', role: 'STAFF' },
      { actorId: null },
    );
    ctx.clock.advanceSeconds(72 * 3600);
    await expectCode(ctx.service.startEnrollment(invitation.enrollToken), 'STAFF_ENROLL_INVALID');
  });

  it('refuses a weak password and a wrong first code', async () => {
    const ctx = setup();
    const invitation = await ctx.service.invite(
      { email: 'editor@example.test', fullName: 'E', role: 'CONTENT_EDITOR' },
      { actorId: null },
    );
    await expectCode(ctx.service.completeEnrollment(invitation.enrollToken, PASSWORD, '123456', META), 'STAFF_ENROLL_INVALID');

    const { secret } = await ctx.service.startEnrollment(invitation.enrollToken);
    const weak = await expectCode(
      ctx.service.completeEnrollment(invitation.enrollToken, 'password1234', ctx.codeFor(secret), META),
      'PASSWORD_WEAK',
    );
    expect(weak.details).toEqual({ reason: 'TOO_COMMON' });
    const wrong = ctx.codeFor(secret) === '000000' ? '111111' : '000000';
    await expectCode(ctx.service.completeEnrollment(invitation.enrollToken, PASSWORD, wrong, META), 'TOTP_INVALID');
  });
});

describe('StaffAuthService — login', () => {
  it('needs the password and then a code, and issues a staff session', async () => {
    const ctx = setup();
    const { secret, invitation } = await enrolled(ctx);
    const { mfaToken, mfaExpiresIn } = await ctx.service.login('EDITOR@example.test', PASSWORD, META);
    expect(mfaExpiresIn).toBe(300);
    // The intermediate token is not a session.
    await expect(ctx.jwt.verifyAsync(mfaToken)).rejects.toThrow();

    const result = await ctx.service.verifyCode(mfaToken, ctx.codeFor(secret), META);
    const claims = await ctx.jwt.verifyAsync<AccessTokenClaims>(result.accessToken);
    expect(claims).toMatchObject({ sub: invitation.userId, scp: 'staff' });
    expect(ctx.audit.rows.at(-1)).toMatchObject({ action: 'STAFF_LOGIN', actorId: invitation.userId, ip: '203.0.113.7' });
  });

  it('answers every failure the same way and records why', async () => {
    const ctx = setup();
    await enrolled(ctx);
    await ctx.service.invite({ email: 'pending@example.test', fullName: 'P', role: 'STAFF' }, { actorId: null });

    await expectCode(ctx.service.login('nobody@example.test', PASSWORD, META), 'STAFF_LOGIN_FAILED');
    await expectCode(ctx.service.login('pending@example.test', PASSWORD, META), 'STAFF_LOGIN_FAILED');
    await expectCode(ctx.service.login('editor@example.test', 'yanlış parola yanlış', META), 'STAFF_LOGIN_FAILED');

    const reasons = ctx.audit.rows.filter((r) => r.action === 'STAFF_LOGIN_FAILED').map((r) => r.diff?.reason);
    expect(reasons).toEqual(['UNKNOWN_EMAIL', 'NOT_ENROLLED', 'BAD_PASSWORD']);
    expect(JSON.stringify(ctx.audit.rows)).not.toContain('nobody@example.test');
  });

  it('locks the account for 15 minutes after 5 wrong passwords', async () => {
    const ctx = setup();
    const { secret } = await enrolled(ctx);
    for (let i = 0; i < 5; i++) {
      await expectCode(ctx.service.login('editor@example.test', 'yanlış parola yanlış', META), 'STAFF_LOGIN_FAILED');
    }
    expect(ctx.audit.actions()).toContain('STAFF_LOCKED');
    // Even the right password is refused while locked.
    await expectCode(ctx.service.login('editor@example.test', PASSWORD, META), 'STAFF_LOGIN_FAILED');

    ctx.clock.advanceSeconds(15 * 60);
    await expect(login(ctx, secret)).resolves.toHaveProperty('accessToken');
  });

  it('counts wrong codes towards the lock too', async () => {
    const ctx = setup();
    const { secret } = await enrolled(ctx);
    const { mfaToken } = await ctx.service.login('editor@example.test', PASSWORD, META);
    const wrong = ctx.codeFor(secret) === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) {
      await expectCode(ctx.service.verifyCode(mfaToken, wrong, META), 'STAFF_LOGIN_FAILED');
    }
    await expectCode(ctx.service.verifyCode(mfaToken, ctx.codeFor(secret), META), 'STAFF_LOGIN_FAILED');
  });

  it('accepts each code only once', async () => {
    const ctx = setup();
    const { secret } = await enrolled(ctx);
    const code = ctx.codeFor(secret);
    const first = await ctx.service.login('editor@example.test', PASSWORD, META);
    await ctx.service.verifyCode(first.mfaToken, code, META);

    const second = await ctx.service.login('editor@example.test', PASSWORD, META);
    await expectCode(ctx.service.verifyCode(second.mfaToken, code, META), 'STAFF_LOGIN_FAILED');
    ctx.clock.advanceSeconds(30);
    await expect(ctx.service.verifyCode(second.mfaToken, ctx.codeFor(secret), META)).resolves.toHaveProperty('staff');
  });

  it('rejects expired, forged and wrong-type intermediate tokens', async () => {
    const ctx = setup();
    const { secret, invitation, result } = await enrolled(ctx);
    const code = ctx.codeFor(secret);
    const expired = await ctx.mfaJwt.signAsync({
      sub: invitation.userId,
      typ: 'staff-mfa',
      exp: Math.floor(Date.now() / 1000) - 1,
    });
    await expectCode(ctx.service.verifyCode(expired, code, META), 'STAFF_MFA_EXPIRED');
    await expectCode(ctx.service.verifyCode(result.accessToken, code, META), 'STAFF_MFA_EXPIRED');
    const otherType = await ctx.mfaJwt.signAsync({ sub: invitation.userId, typ: 'something-else' });
    await expectCode(ctx.service.verifyCode(otherType, code, META), 'STAFF_MFA_EXPIRED');
  });

  it('tells a suspended person with the right password that the account is closed', async () => {
    const ctx = setup();
    const { invitation } = await enrolled(ctx);
    ctx.users.users.get(invitation.userId)!.status = 'SUSPENDED';
    await expectCode(ctx.service.login('editor@example.test', PASSWORD, META), 'ACCOUNT_DISABLED');
  });

  it('re-inviting resets the credentials and ends open sessions', async () => {
    const ctx = setup();
    const { result } = await enrolled(ctx);
    const again = await ctx.service.invite(
      { email: 'editor@example.test', fullName: '[ÖRNEK] Editör', role: 'UNIT_MANAGER' },
      { actorId: null },
    );
    expect(again.created).toBe(false);
    await expectCode(ctx.service.refresh(result.refreshToken), 'REFRESH_REUSED');
    await expectCode(ctx.service.login('editor@example.test', PASSWORD, META), 'STAFF_LOGIN_FAILED');
    expect(ctx.audit.rows.at(-2)).toMatchObject({ action: 'STAFF_INVITED', diff: { role: 'UNIT_MANAGER', reset: true } });
  });

  it('refreshes and logs out staff sessions only', async () => {
    const ctx = setup();
    const { result } = await enrolled(ctx);
    const rotated = await ctx.service.refresh(result.refreshToken);
    await ctx.service.logout(rotated.refreshToken);
    await expectCode(ctx.service.refresh(rotated.refreshToken), 'REFRESH_REUSED');

    const citizen = await ctx.tokens.issue({ id: 'c1', role: 'CITIZEN', status: 'ACTIVE', kvkkConsentAt: null }, null);
    await expectCode(ctx.service.refresh(citizen.refreshToken), 'REFRESH_INVALID');
  });
});

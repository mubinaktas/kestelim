import { JwtService } from '@nestjs/jwt';
import { ApiError } from '../common/api-error';
import { AccessTokenClaims } from './auth.types';
import { TokenService } from './token.service';
import {
  FakeClock,
  InMemoryRefreshTokenRepository,
  InMemoryUserRepository,
  TEST_AUTH_CONFIG,
} from './testing/in-memory-repositories';

const SECRET = 'test-jwt-secret-test-jwt-secret-000001';

async function setup() {
  const clock = new FakeClock();
  const jwt = new JwtService({ secret: SECRET });
  const repo = new InMemoryRefreshTokenRepository(clock);
  const users = new InMemoryUserRepository();
  const service = new TokenService(jwt, repo, users, clock, TEST_AUTH_CONFIG);
  const { user } = await users.findOrCreateByPhone('+905321234567');
  return { clock, jwt, repo, users, service, user };
}

async function expectCode(promise: Promise<unknown>, code: string): Promise<void> {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(ApiError);
  expect((err as ApiError).code).toBe(code);
}

describe('TokenService', () => {
  it('issues a verifiable 15-minute access token and a hashed refresh token', async () => {
    const { service, jwt, repo, user } = await setup();
    const pair = await service.issue(user, 'device-1');

    const claims = await jwt.verifyAsync<AccessTokenClaims & { exp: number; iat: number }>(pair.accessToken);
    expect(claims.sub).toBe(user.id);
    expect(claims.role).toBe('CITIZEN');
    expect(claims.did).toBe('device-1');
    expect(claims.scp).toBe('citizen');
    expect(claims.exp - claims.iat).toBe(900);
    expect(pair.accessTokenExpiresIn).toBe(900);

    expect(repo.rows).toHaveLength(1);
    expect(repo.rows[0].tokenHash).not.toBe(pair.refreshToken);
    expect(new Date(pair.refreshTokenExpiresAt).getTime() - Date.parse('2026-12-07T09:00:00.000Z')).toBe(
      30 * 24 * 3600 * 1000,
    );
  });

  it('rotates: the new token works, the old one is revoked', async () => {
    const { service, user, repo } = await setup();
    const first = await service.issue(user, null);
    const second = await service.rotate(first.refreshToken);

    expect(second.refreshToken).not.toBe(first.refreshToken);
    expect(repo.rows).toHaveLength(2);
    expect(repo.rows[0].revokedAt).not.toBeNull();
    expect(repo.rows[1].familyId).toBe(repo.rows[0].familyId);
    await expect(service.rotate(second.refreshToken)).resolves.toBeDefined();
  });

  it('detects reuse of a rotated token and revokes the whole family', async () => {
    const { service, user, repo } = await setup();
    const first = await service.issue(user, null);
    const second = await service.rotate(first.refreshToken);

    // attacker replays the stolen first token
    await expectCode(service.rotate(first.refreshToken), 'REFRESH_REUSED');
    // the legitimate holder of the newest token is logged out too
    await expectCode(service.rotate(second.refreshToken), 'REFRESH_REUSED');
    expect(repo.rows.every((r) => r.revokedAt !== null)).toBe(true);
  });

  it('allows only one of two concurrent rotations of the same token', async () => {
    const { service, user } = await setup();
    const first = await service.issue(user, null);
    const results = await Promise.allSettled([service.rotate(first.refreshToken), service.rotate(first.refreshToken)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  });

  it('rejects unknown and expired refresh tokens', async () => {
    const { service, user, clock } = await setup();
    await expectCode(service.rotate('x'.repeat(43)), 'REFRESH_INVALID');

    const pair = await service.issue(user, null);
    clock.advanceSeconds(30 * 24 * 3600);
    await expectCode(service.rotate(pair.refreshToken), 'REFRESH_INVALID');
  });

  it('refuses to refresh for a suspended account', async () => {
    const { service, user, users } = await setup();
    const pair = await service.issue(user, null);
    users.users.get(user.id)!.status = 'SUSPENDED';
    await expectCode(service.rotate(pair.refreshToken), 'REFRESH_INVALID');
  });

  it('logout revokes the family; unknown tokens are ignored', async () => {
    const { service, user, repo } = await setup();
    const pair = await service.issue(user, null);
    await service.revoke(pair.refreshToken);
    expect(repo.rows[0].revokedAt).not.toBeNull();
    await expect(service.revoke('unknown-token-unknown-token')).resolves.toBeUndefined();
  });

  it('keeps citizen and staff sessions apart', async () => {
    const { service, user, users, repo } = await setup();
    users.users.get(user.id)!.role = 'CONTENT_EDITOR';
    const staff = await service.issue({ ...user, role: 'CONTENT_EDITOR' }, null, 'STAFF');
    const citizen = await service.issue(user, null);

    expect((await service.verifyAccessToken(staff.accessToken)).scp).toBe('staff');
    expect(new Date(staff.refreshTokenExpiresAt).getTime() - Date.parse('2026-12-07T09:00:00.000Z')).toBe(12 * 3600 * 1000);
    expect(repo.rows[0].scope).toBe('STAFF');

    // Each refresh token only works at its own door; a wrong door does not revoke anything.
    await expectCode(service.rotate(staff.refreshToken), 'REFRESH_INVALID');
    await expectCode(service.rotate(citizen.refreshToken, 'STAFF'), 'REFRESH_INVALID');
    await service.revoke(staff.refreshToken);
    expect(repo.rows.every((r) => r.revokedAt === null)).toBe(true);

    const rotated = await service.rotate(staff.refreshToken, 'STAFF');
    expect((await service.verifyAccessToken(rotated.accessToken)).scp).toBe('staff');
  });

  it('ends a staff session when the person is no longer staff', async () => {
    const { service, user, users } = await setup();
    users.users.get(user.id)!.role = 'STAFF';
    const pair = await service.issue({ ...user, role: 'STAFF' }, null, 'STAFF');
    users.users.get(user.id)!.role = 'CITIZEN';
    await expectCode(service.rotate(pair.refreshToken, 'STAFF'), 'REFRESH_INVALID');
  });

  it('rejects forged or foreign access tokens', async () => {
    const { service, user } = await setup();
    const pair = await service.issue(user, null);
    await expect(service.verifyAccessToken(pair.accessToken)).resolves.toMatchObject({ sub: user.id });
    const foreign = await new JwtService({ secret: 'another-secret-another-secret-000002' }).signAsync({
      sub: user.id,
      role: 'SUPER_ADMIN',
      scp: 'staff',
    });
    await expectCode(service.verifyAccessToken(foreign), 'UNAUTHENTICATED');
    await expectCode(service.verifyAccessToken('not-a-jwt'), 'UNAUTHENTICATED');
  });

  it('revokes every staff session of a user at once', async () => {
    const { service, user, repo } = await setup();
    await service.issue(user, null, 'STAFF');
    await service.issue(user, null, 'STAFF');
    await service.issue(user, null);
    expect(await service.revokeAllSessions(user.id, 'STAFF')).toBe(2);
    expect(repo.rows.filter((r) => r.revokedAt === null).map((r) => r.scope)).toEqual(['CITIZEN']);
  });
});

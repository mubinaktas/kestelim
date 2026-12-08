import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { generateOpaqueToken, sha256Hex } from '../common/crypto';
import { RefreshTokenRepository, UserRepository } from './auth.repositories';
import { AccessTokenClaims, AUTH_CONFIG, AuthConfig, AuthUser, isStaffRole, TokenPair, TokenScope } from './auth.types';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/**
 * Short-lived JWT access tokens + opaque, rotating refresh tokens (CLAUDE.md §5.3).
 * Presenting an already-rotated refresh token is treated as theft: the whole family is revoked.
 * Clients must therefore serialize refresh calls (one in flight at a time).
 */
@Injectable()
export class TokenService {
  private readonly logger = new Logger(TokenService.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly users: UserRepository,
    private readonly clock: Clock,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async issue(
    user: AuthUser,
    deviceId: string | null,
    scope: TokenScope = 'CITIZEN',
    familyId: string = randomUUID(),
  ): Promise<TokenPair> {
    const now = this.clock.now();
    const claims: AccessTokenClaims = {
      sub: user.id,
      role: user.role,
      scp: scope === 'STAFF' ? 'staff' : 'citizen',
      ...(deviceId ? { did: deviceId } : {}),
    };
    const accessToken = await this.jwt.signAsync(claims, { expiresIn: this.config.accessTokenTtlSeconds });

    const refreshToken = generateOpaqueToken();
    const ttlMs =
      scope === 'STAFF' ? this.config.staffRefreshTokenTtlHours * HOUR_MS : this.config.refreshTokenTtlDays * DAY_MS;
    const expiresAt = new Date(now.getTime() + ttlMs);
    await this.refreshTokens.create({
      userId: user.id,
      deviceId,
      familyId,
      scope,
      tokenHash: sha256Hex(refreshToken),
      expiresAt,
    });

    return {
      accessToken,
      accessTokenExpiresIn: this.config.accessTokenTtlSeconds,
      refreshToken,
      refreshTokenExpiresAt: expiresAt.toISOString(),
    };
  }

  /** Verifies signature, issuer and expiry; throws UNAUTHENTICATED otherwise. Scope checks are the guard's job. */
  async verifyAccessToken(token: string): Promise<AccessTokenClaims> {
    try {
      const claims = await this.jwt.verifyAsync<AccessTokenClaims>(token);
      if (typeof claims.sub !== 'string' || (claims.scp !== 'citizen' && claims.scp !== 'staff')) {
        throw new Error('malformed claims');
      }
      return claims;
    } catch {
      throw new ApiError('UNAUTHENTICATED', HttpStatus.UNAUTHORIZED);
    }
  }

  /**
   * `scope` is the door the token is presented at: a staff refresh token is not accepted by the
   * citizen endpoint and vice versa.
   */
  async rotate(rawRefreshToken: string, scope: TokenScope = 'CITIZEN'): Promise<TokenPair> {
    const now = this.clock.now();
    const record = await this.refreshTokens.findByHash(sha256Hex(rawRefreshToken));
    if (!record || record.scope !== scope) throw new ApiError('REFRESH_INVALID', HttpStatus.UNAUTHORIZED);

    if (record.revokedAt) {
      const revoked = await this.refreshTokens.revokeFamily(record.familyId, now);
      this.logger.warn(`Refresh token reuse detected user=${record.userId} family=${record.familyId} revoked=${revoked}`);
      throw new ApiError('REFRESH_REUSED', HttpStatus.UNAUTHORIZED);
    }
    if (record.expiresAt.getTime() <= now.getTime()) {
      throw new ApiError('REFRESH_INVALID', HttpStatus.UNAUTHORIZED);
    }

    // Two concurrent rotations of the same token: only one wins; the loser is treated as reuse.
    if (!(await this.refreshTokens.revokeIfActive(record.id, now))) {
      await this.refreshTokens.revokeFamily(record.familyId, now);
      throw new ApiError('REFRESH_REUSED', HttpStatus.UNAUTHORIZED);
    }

    const user = await this.users.findById(record.userId);
    if (!user || user.status !== 'ACTIVE' || (scope === 'STAFF' && !isStaffRole(user.role))) {
      await this.refreshTokens.revokeFamily(record.familyId, now);
      throw new ApiError('REFRESH_INVALID', HttpStatus.UNAUTHORIZED);
    }

    return this.issue(user, record.deviceId, scope, record.familyId);
  }

  /** Logout: revokes the token's whole family. Silent if the token is unknown or from the other scope. */
  async revoke(rawRefreshToken: string, scope: TokenScope = 'CITIZEN'): Promise<void> {
    const record = await this.refreshTokens.findByHash(sha256Hex(rawRefreshToken));
    if (record?.scope === scope) await this.refreshTokens.revokeFamily(record.familyId, this.clock.now());
  }

  /** Ends every session of the user in the scope (credential reset, account suspension). */
  revokeAllSessions(userId: string, scope: TokenScope): Promise<number> {
    return this.refreshTokens.revokeAllForUser(userId, scope, this.clock.now());
  }
}

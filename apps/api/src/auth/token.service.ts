import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { generateOpaqueToken, sha256Hex } from '../common/crypto';
import { RefreshTokenRepository, UserRepository } from './auth.repositories';
import { AccessTokenClaims, AUTH_CONFIG, AuthConfig, AuthUser, TokenPair } from './auth.types';

const DAY_MS = 24 * 60 * 60 * 1000;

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

  async issue(user: AuthUser, deviceId: string | null, familyId: string = randomUUID()): Promise<TokenPair> {
    const now = this.clock.now();
    const claims: AccessTokenClaims = {
      sub: user.id,
      role: user.role,
      typ: 'citizen',
      ...(deviceId ? { did: deviceId } : {}),
    };
    const accessToken = await this.jwt.signAsync(claims, { expiresIn: this.config.accessTokenTtlSeconds });

    const refreshToken = generateOpaqueToken();
    const expiresAt = new Date(now.getTime() + this.config.refreshTokenTtlDays * DAY_MS);
    await this.refreshTokens.create({
      userId: user.id,
      deviceId,
      familyId,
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

  async rotate(rawRefreshToken: string): Promise<TokenPair> {
    const now = this.clock.now();
    const record = await this.refreshTokens.findByHash(sha256Hex(rawRefreshToken));
    if (!record) throw new ApiError('REFRESH_INVALID', HttpStatus.UNAUTHORIZED);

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
    if (!user || user.status !== 'ACTIVE') {
      await this.refreshTokens.revokeFamily(record.familyId, now);
      throw new ApiError('REFRESH_INVALID', HttpStatus.UNAUTHORIZED);
    }

    return this.issue(user, record.deviceId, record.familyId);
  }

  /** Logout: revokes the token's whole family. Silent if the token is unknown. */
  async revoke(rawRefreshToken: string): Promise<void> {
    const record = await this.refreshTokens.findByHash(sha256Hex(rawRefreshToken));
    if (record) await this.refreshTokens.revokeFamily(record.familyId, this.clock.now());
  }
}

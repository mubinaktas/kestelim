import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { generateOpaqueToken, sha256Hex } from '../common/crypto';
import { RefreshTokenRepository, SessionAudience, UserRepository } from './auth.repositories';
import { AccessTokenClaims, AUTH_CONFIG, AuthConfig, AuthUser, TokenPair } from './auth.types';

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

  /**
   * Citizen sessions come from SMS OTP login, staff sessions only from password + TOTP
   * (StaffAuthService). The audience is stored on the refresh token and kept on rotation.
   */
  async issue(
    user: AuthUser,
    deviceId: string | null,
    familyId: string = randomUUID(),
    audience: SessionAudience = 'CITIZEN',
  ): Promise<TokenPair> {
    const now = this.clock.now();
    const staff = audience === 'STAFF';
    const accessTtl = staff ? this.config.staffAccessTokenTtlSeconds : this.config.accessTokenTtlSeconds;
    const claims: AccessTokenClaims = {
      sub: user.id,
      role: user.role,
      typ: staff ? 'staff' : 'citizen',
      ...(deviceId ? { did: deviceId } : {}),
    };
    const accessToken = await this.jwt.signAsync(claims, { expiresIn: accessTtl });

    const refreshToken = generateOpaqueToken();
    const expiresAt = new Date(
      now.getTime() + (staff ? this.config.staffRefreshTokenTtlHours * HOUR_MS : this.config.refreshTokenTtlDays * DAY_MS),
    );
    await this.refreshTokens.create({
      userId: user.id,
      deviceId,
      familyId,
      audience,
      tokenHash: sha256Hex(refreshToken),
      expiresAt,
    });

    return {
      accessToken,
      accessTokenExpiresIn: accessTtl,
      refreshToken,
      refreshTokenExpiresAt: expiresAt.toISOString(),
    };
  }

  /** Rotates a refresh token of the given audience (citizen and panel refresh endpoints are separate). */
  async rotate(rawRefreshToken: string, audience: SessionAudience = 'CITIZEN'): Promise<TokenPair> {
    const now = this.clock.now();
    const record = await this.refreshTokens.findByHash(sha256Hex(rawRefreshToken));
    if (!record || record.audience !== audience) throw new ApiError('REFRESH_INVALID', HttpStatus.UNAUTHORIZED);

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

    return this.issue(user, record.deviceId, record.familyId, record.audience);
  }

  /** Logout: revokes the token's whole family. Silent if the token is unknown or of another audience. */
  async revoke(rawRefreshToken: string, audience: SessionAudience = 'CITIZEN'): Promise<void> {
    const record = await this.refreshTokens.findByHash(sha256Hex(rawRefreshToken));
    if (record && record.audience === audience) await this.refreshTokens.revokeFamily(record.familyId, this.clock.now());
  }

  revokeAllForUser(userId: string, audience: SessionAudience, exceptFamilyId?: string): Promise<number> {
    return this.refreshTokens.revokeAllForUser(userId, audience, this.clock.now(), exceptFamilyId);
  }

  /** Family id of a (still valid) refresh token, e.g. to keep the current session on password change. */
  async familyOf(rawRefreshToken: string): Promise<string | null> {
    const record = await this.refreshTokens.findByHash(sha256Hex(rawRefreshToken));
    return record && !record.revokedAt ? record.familyId : null;
  }
}

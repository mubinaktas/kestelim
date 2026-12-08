import type { AuthUser, DeviceInfo, TokenScope } from './auth.types';

// Abstract classes double as Nest DI tokens; Prisma implementations live in ./prisma,
// in-memory ones (for unit tests) in ./testing.

export interface OtpRecord {
  id: string;
  phoneE164: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  consumedAt: Date | null;
  invalidatedAt: Date | null;
  ip: string | null;
  createdAt: Date;
}

export abstract class OtpRepository {
  abstract create(data: { phoneE164: string; codeHash: string; expiresAt: Date; ip: string | null }): Promise<OtpRecord>;
  /** Requests created at or after `since`, filtered by phone and/or IP. */
  abstract countCreatedSince(filter: { phoneE164?: string; ip?: string }, since: Date): Promise<number>;
  /** Newest request for the phone that is neither consumed nor invalidated (may be expired). */
  abstract findLatestUsable(phoneE164: string): Promise<OtpRecord | null>;
  /** Invalidate every usable request for the phone (a new code supersedes older ones). */
  abstract invalidateUsable(phoneE164: string, at: Date): Promise<void>;
  /**
   * Atomically counts one verification attempt. Returns the new attempt count, or null if the
   * limit was already reached / the request is no longer usable.
   */
  abstract registerAttempt(id: string, maxAttempts: number): Promise<number | null>;
  /** Atomically marks the request consumed; false if it was already consumed or invalidated. */
  abstract consume(id: string, at: Date): Promise<boolean>;
}

export interface RefreshTokenRecord {
  id: string;
  userId: string;
  deviceId: string | null;
  familyId: string;
  scope: TokenScope;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

export abstract class RefreshTokenRepository {
  abstract create(data: {
    userId: string;
    deviceId: string | null;
    familyId: string;
    scope: TokenScope;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<RefreshTokenRecord>;
  abstract findByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  /** Atomically revokes one token; false if it was already revoked. */
  abstract revokeIfActive(id: string, at: Date): Promise<boolean>;
  /** Revokes all still-active tokens of the family; returns how many were revoked. */
  abstract revokeFamily(familyId: string, at: Date): Promise<number>;
  /** Revokes every active token of the user in the scope (e.g. after a staff credential reset). */
  abstract revokeAllForUser(userId: string, scope: TokenScope, at: Date): Promise<number>;
}

export abstract class UserRepository {
  abstract findOrCreateByPhone(phoneE164: string): Promise<{ user: AuthUser; created: boolean }>;
  abstract findById(id: string): Promise<AuthUser | null>;
  abstract upsertDevice(userId: string, device: DeviceInfo, at: Date): Promise<{ id: string }>;
  abstract recordLogin(userId: string, at: Date): Promise<void>;
}

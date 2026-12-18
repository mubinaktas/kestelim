/** Domain types for the auth module — kept independent of Prisma so services are unit-testable. */

export const USER_ROLES = [
  'CITIZEN',
  'STAFF',
  'UNIT_MANAGER',
  'CONTENT_EDITOR',
  'LIBRARY_STAFF',
  'ADMIN',
  'SUPER_ADMIN',
] as const;
export type Role = (typeof USER_ROLES)[number];

export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DELETED';
export type Platform = 'ANDROID' | 'IOS' | 'WEB';

export interface AuthUser {
  id: string;
  role: Role;
  status: AccountStatus;
  kvkkConsentAt: Date | null;
  kvkkVersion: string | null;
}

export interface DeviceInfo {
  installationId: string;
  platform: Platform;
  appVersion?: string;
  model?: string;
  fcmToken?: string;
}

export interface AuthConfig {
  otpPepper: string;
  otpTtlSeconds: number;
  otpMaxAttempts: number;
  otpMaxPerPhonePerHour: number;
  otpMaxPerIpPerHour: number;
  accessTokenTtlSeconds: number;
  refreshTokenTtlDays: number;
  /** Current KVKK notice version (KVKK_NOTICE_VERSION). */
  kvkkNoticeVersion: string;
  /** Panel sessions are short (CLAUDE.md §8.2). */
  staffAccessTokenTtlSeconds: number;
  staffRefreshTokenTtlHours: number;
}

export const AUTH_CONFIG = Symbol('AUTH_CONFIG');

export interface TokenPair {
  accessToken: string;
  /** seconds */
  accessTokenExpiresIn: number;
  refreshToken: string;
  /** ISO-8601 */
  refreshTokenExpiresAt: string;
}

export interface AccessTokenClaims {
  sub: string;
  role: Role;
  /** Token audience: citizen (SMS OTP) or staff (password + TOTP). Missing = citizen. */
  typ?: 'citizen' | 'staff';
  /** device id */
  did?: string;
  /** Issued-at (seconds), set by the JWT library. */
  iat?: number;
}

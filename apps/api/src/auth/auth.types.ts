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

/** Roles that sign in to the staff panel (everyone except citizens). */
export const STAFF_ROLES = USER_ROLES.filter((r): r is Exclude<Role, 'CITIZEN'> => r !== 'CITIZEN');
export type StaffRole = (typeof STAFF_ROLES)[number];

export function isStaffRole(role: Role): role is StaffRole {
  return role !== 'CITIZEN';
}

/** Which door a session came through: the citizen app (phone OTP) or the staff panel (password + TOTP). */
export type TokenScope = 'CITIZEN' | 'STAFF';

export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DELETED';
export type Platform = 'ANDROID' | 'IOS' | 'WEB';

export interface AuthUser {
  id: string;
  role: Role;
  status: AccountStatus;
  kvkkConsentAt: Date | null;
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
  /** Staff sessions are shorter: one working day by default. */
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
  /** Session scope; guards must check it so a citizen session never reaches the staff panel. */
  scp: 'citizen' | 'staff';
  /** device id */
  did?: string;
}

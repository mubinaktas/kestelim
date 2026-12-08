import type { AccountStatus, Role, StaffRole, TokenPair } from '../auth/auth.types';

/** A staff sign-in record joined with its user row. */
export interface StaffAccount {
  userId: string;
  email: string;
  fullName: string | null;
  role: Role;
  status: AccountStatus;
  passwordHash: string | null;
  /** AES-GCM sealed base32 seed (SecretBox, context = userId). Set at enrolment start. */
  totpSecretEnc: string | null;
  /** Set once the first code was confirmed; login requires it. */
  totpEnabledAt: Date | null;
  totpLastStep: number | null;
  failedAttempts: number;
  lockedUntil: Date | null;
  enrollExpiresAt: Date | null;
}

export interface StaffAuthConfig {
  /** Wrong passwords or codes in a row before the account locks. */
  maxFailedAttempts: number;
  lockMinutes: number;
  /** How long an invitation / reset link stays valid. */
  enrollTtlHours: number;
  /** Time between the password step and the code step. */
  mfaTtlSeconds: number;
}

export const STAFF_AUTH_CONFIG = Symbol('STAFF_AUTH_CONFIG');

export const DEFAULT_STAFF_AUTH_CONFIG: StaffAuthConfig = {
  maxFailedAttempts: 5,
  lockMinutes: 15,
  enrollTtlHours: 72,
  mfaTtlSeconds: 300,
};

export interface StaffProfile {
  id: string;
  email: string;
  fullName: string | null;
  role: Role;
}

export interface StaffLoginResult extends TokenPair {
  staff: StaffProfile;
}

export interface StaffInvitation {
  userId: string;
  email: string;
  role: StaffRole;
  /** One-time secret for the enrolment link; shown once, only its hash is stored. */
  enrollToken: string;
  expiresAt: Date;
  /** False when an existing account's credentials were reset. */
  created: boolean;
}

/** Lower-cased, trimmed; staff e-mails are compared case-insensitively. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

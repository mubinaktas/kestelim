import type { AccountStatus, Role } from '../auth/auth.types';

export interface StaffCredentialRecord {
  id: string;
  userId: string;
  email: string;
  passwordHash: string;
  passwordChangedAt: Date;
  totpSecretEnc: string | null;
  totpEnabledAt: Date | null;
  totpLastStep: number | null;
  mustChangePassword: boolean;
  failedAttempts: number;
  lockedUntil: Date | null;
  user: { id: string; role: Role; status: AccountStatus; fullName: string | null };
}

export interface NewStaff {
  email: string;
  fullName: string;
  role: Role;
  passwordHash: string;
  unitIds: string[];
  at: Date;
}

export abstract class StaffCredentialRepository {
  abstract findByEmail(email: string): Promise<StaffCredentialRecord | null>;
  abstract findByUserId(userId: string): Promise<StaffCredentialRecord | null>;
  /** Creates user (role) + credential + unit memberships. Throws on duplicate e-mail. */
  abstract createStaff(data: NewStaff): Promise<{ userId: string }>;
  /** Atomically counts a failure; at `max` failures the account is locked for `lockMs` and the counter restarts. */
  abstract registerFailure(id: string, at: Date, max: number, lockMs: number): Promise<{ locked: boolean }>;
  abstract recordSuccessfulLogin(id: string, at: Date): Promise<void>;
  /** Stores a new (not yet active) TOTP secret. No-op if TOTP is already enabled. */
  abstract setPendingTotp(id: string, sealedSecret: string): Promise<boolean>;
  /** Activates TOTP and stores recovery code hashes, only if not yet enabled. */
  abstract enableTotp(id: string, step: number, at: Date, recoveryCodeHashes: string[]): Promise<boolean>;
  /** Atomically moves the last used step forward; false if `step` was already used (replay). */
  abstract advanceTotpStep(id: string, step: number): Promise<boolean>;
  /** Atomically marks an unused recovery code as used. */
  abstract consumeRecoveryCode(id: string, codeHash: string, at: Date): Promise<boolean>;
  abstract replaceRecoveryCodes(id: string, codeHashes: string[]): Promise<void>;
  abstract countUnusedRecoveryCodes(id: string): Promise<number>;
  abstract setPassword(id: string, passwordHash: string, at: Date): Promise<void>;
}

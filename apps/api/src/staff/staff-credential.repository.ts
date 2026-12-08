import type { StaffRole } from '../auth/auth.types';
import type { StaffAccount } from './staff.types';

// Abstract class doubles as the Nest DI token; Prisma implementation in ./prisma, in-memory in ./testing.

export abstract class StaffCredentialRepository {
  abstract findByEmail(email: string): Promise<StaffAccount | null>;
  abstract findByUserId(userId: string): Promise<StaffAccount | null>;
  abstract findByEnrollTokenHash(tokenHash: string): Promise<StaffAccount | null>;
  /**
   * Creates a staff user with a pending enrolment, or resets an existing one: password, TOTP and
   * lockout are cleared and a new enrolment token replaces the old.
   */
  abstract upsertInvite(data: {
    email: string;
    fullName: string;
    role: StaffRole;
    enrollTokenHash: string;
    enrollExpiresAt: Date;
  }): Promise<{ userId: string; created: boolean }>;
  /** Stores a new, not yet confirmed TOTP seed (enrolment step 1). */
  abstract setPendingTotp(userId: string, sealedSecret: string): Promise<void>;
  /**
   * Atomically finishes enrolment if the given enrolment token is still the current one: sets the
   * password, enables TOTP at `totpStep`, clears the token. False if the token was used or replaced.
   */
  abstract completeEnrollment(
    userId: string,
    enrollTokenHash: string,
    data: { passwordHash: string; totpStep: number; at: Date },
  ): Promise<boolean>;
  /** Counts one failure; on reaching `maxAttempts` locks until `lockUntil` and restarts the count. */
  abstract registerFailure(userId: string, maxAttempts: number, lockUntil: Date): Promise<{ locked: boolean }>;
  abstract resetFailures(userId: string): Promise<void>;
  /** Atomically records `step` as used if it is newer than the last accepted one (no code reuse). */
  abstract acceptTotpStep(userId: string, step: number): Promise<boolean>;
  abstract updatePasswordHash(userId: string, passwordHash: string): Promise<void>;
}

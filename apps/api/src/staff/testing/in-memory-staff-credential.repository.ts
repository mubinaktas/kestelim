import { randomUUID } from 'node:crypto';
import type { StaffRole } from '../../auth/auth.types';
import { InMemoryUserRepository } from '../../auth/testing/in-memory-repositories';
import { StaffCredentialRepository } from '../staff-credential.repository';
import type { StaffAccount } from '../staff.types';

interface CredentialRow {
  userId: string;
  email: string;
  fullName: string;
  passwordHash: string | null;
  totpSecretEnc: string | null;
  totpEnabledAt: Date | null;
  totpLastStep: number | null;
  failedAttempts: number;
  lockedUntil: Date | null;
  enrollTokenHash: string | null;
  enrollExpiresAt: Date | null;
}

/** Test double mirroring the Prisma repository; staff users live in the shared in-memory user store. */
export class InMemoryStaffCredentialRepository extends StaffCredentialRepository {
  readonly rows: CredentialRow[] = [];

  constructor(private readonly users: InMemoryUserRepository) {
    super();
  }

  findByEmail(email: string): Promise<StaffAccount | null> {
    return Promise.resolve(this.account(this.rows.find((r) => r.email === email)));
  }

  findByUserId(userId: string): Promise<StaffAccount | null> {
    return Promise.resolve(this.account(this.rows.find((r) => r.userId === userId)));
  }

  findByEnrollTokenHash(tokenHash: string): Promise<StaffAccount | null> {
    return Promise.resolve(this.account(this.rows.find((r) => r.enrollTokenHash === tokenHash)));
  }

  upsertInvite(data: {
    email: string;
    fullName: string;
    role: StaffRole;
    enrollTokenHash: string;
    enrollExpiresAt: Date;
  }): Promise<{ userId: string; created: boolean }> {
    const reset = {
      passwordHash: null,
      totpSecretEnc: null,
      totpEnabledAt: null,
      totpLastStep: null,
      failedAttempts: 0,
      lockedUntil: null,
      enrollTokenHash: data.enrollTokenHash,
      enrollExpiresAt: data.enrollExpiresAt,
      fullName: data.fullName,
    };
    const existing = this.rows.find((r) => r.email === data.email);
    if (existing) {
      Object.assign(existing, reset);
      const user = this.users.users.get(existing.userId);
      if (user) user.role = data.role;
      return Promise.resolve({ userId: existing.userId, created: false });
    }
    const userId = randomUUID();
    this.users.users.set(userId, {
      id: userId,
      phoneE164: null,
      role: data.role,
      status: 'ACTIVE',
      kvkkConsentAt: null,
      lastLoginAt: null,
    });
    this.rows.push({ userId, email: data.email, ...reset });
    return Promise.resolve({ userId, created: true });
  }

  setPendingTotp(userId: string, sealedSecret: string): Promise<void> {
    Object.assign(this.row(userId), { totpSecretEnc: sealedSecret, totpEnabledAt: null, totpLastStep: null });
    return Promise.resolve();
  }

  completeEnrollment(
    userId: string,
    enrollTokenHash: string,
    data: { passwordHash: string; totpStep: number; at: Date },
  ): Promise<boolean> {
    const r = this.rows.find((x) => x.userId === userId && x.enrollTokenHash === enrollTokenHash);
    if (!r) return Promise.resolve(false);
    Object.assign(r, {
      passwordHash: data.passwordHash,
      totpEnabledAt: data.at,
      totpLastStep: data.totpStep,
      enrollTokenHash: null,
      enrollExpiresAt: null,
      failedAttempts: 0,
      lockedUntil: null,
    });
    return Promise.resolve(true);
  }

  registerFailure(userId: string, maxAttempts: number, lockUntil: Date): Promise<{ locked: boolean }> {
    const r = this.row(userId);
    r.failedAttempts += 1;
    if (r.failedAttempts < maxAttempts) return Promise.resolve({ locked: false });
    r.failedAttempts = 0;
    r.lockedUntil = lockUntil;
    return Promise.resolve({ locked: true });
  }

  resetFailures(userId: string): Promise<void> {
    Object.assign(this.row(userId), { failedAttempts: 0, lockedUntil: null });
    return Promise.resolve();
  }

  acceptTotpStep(userId: string, step: number): Promise<boolean> {
    const r = this.row(userId);
    if (r.totpLastStep !== null && r.totpLastStep >= step) return Promise.resolve(false);
    r.totpLastStep = step;
    return Promise.resolve(true);
  }

  updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
    this.row(userId).passwordHash = passwordHash;
    return Promise.resolve();
  }

  private row(userId: string): CredentialRow {
    const r = this.rows.find((x) => x.userId === userId);
    if (!r) throw new Error(`no staff credential for ${userId}`);
    return r;
  }

  private account(r: CredentialRow | undefined): StaffAccount | null {
    if (!r) return null;
    const user = this.users.users.get(r.userId);
    if (!user) return null;
    return {
      userId: r.userId,
      email: r.email,
      fullName: r.fullName,
      passwordHash: r.passwordHash,
      totpSecretEnc: r.totpSecretEnc,
      totpEnabledAt: r.totpEnabledAt,
      totpLastStep: r.totpLastStep,
      failedAttempts: r.failedAttempts,
      lockedUntil: r.lockedUntil,
      enrollExpiresAt: r.enrollExpiresAt,
      role: user.role,
      status: user.status,
    };
  }
}

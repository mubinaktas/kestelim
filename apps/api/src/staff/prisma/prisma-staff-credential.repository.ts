import { Injectable } from '@nestjs/common';
import type { StaffRole } from '../../auth/auth.types';
import { PrismaService } from '../../prisma/prisma.service';
import { StaffCredentialRepository } from '../staff-credential.repository';
import type { StaffAccount } from '../staff.types';

const SELECT = {
  userId: true,
  email: true,
  passwordHash: true,
  totpSecretEnc: true,
  totpEnabledAt: true,
  totpLastStep: true,
  failedAttempts: true,
  lockedUntil: true,
  enrollExpiresAt: true,
  user: { select: { fullName: true, role: true, status: true } },
} as const;

type Row = {
  userId: string;
  email: string;
  passwordHash: string | null;
  totpSecretEnc: string | null;
  totpEnabledAt: Date | null;
  totpLastStep: number | null;
  failedAttempts: number;
  lockedUntil: Date | null;
  enrollExpiresAt: Date | null;
  user: { fullName: string | null; role: StaffAccount['role']; status: StaffAccount['status'] };
};

function toAccount(row: Row | null): StaffAccount | null {
  if (!row) return null;
  const { user, ...rest } = row;
  return { ...rest, ...user };
}

const CLEARED_CREDENTIALS = {
  passwordHash: null,
  totpSecretEnc: null,
  totpEnabledAt: null,
  totpLastStep: null,
  failedAttempts: 0,
  lockedUntil: null,
} as const;

@Injectable()
export class PrismaStaffCredentialRepository extends StaffCredentialRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findByEmail(email: string): Promise<StaffAccount | null> {
    return toAccount(await this.prisma.staffCredential.findUnique({ where: { email }, select: SELECT }));
  }

  async findByUserId(userId: string): Promise<StaffAccount | null> {
    return toAccount(await this.prisma.staffCredential.findUnique({ where: { userId }, select: SELECT }));
  }

  async findByEnrollTokenHash(tokenHash: string): Promise<StaffAccount | null> {
    return toAccount(
      await this.prisma.staffCredential.findUnique({ where: { enrollTokenHash: tokenHash }, select: SELECT }),
    );
  }

  upsertInvite(data: {
    email: string;
    fullName: string;
    role: StaffRole;
    enrollTokenHash: string;
    enrollExpiresAt: Date;
  }): Promise<{ userId: string; created: boolean }> {
    const { email, fullName, role, enrollTokenHash, enrollExpiresAt } = data;
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.staffCredential.findUnique({ where: { email }, select: { userId: true } });
      if (existing) {
        await tx.user.update({ where: { id: existing.userId }, data: { fullName, role } });
        await tx.staffCredential.update({
          where: { userId: existing.userId },
          data: { ...CLEARED_CREDENTIALS, enrollTokenHash, enrollExpiresAt },
        });
        return { userId: existing.userId, created: false };
      }
      const user = await tx.user.create({
        data: { fullName, role, staffCredential: { create: { email, enrollTokenHash, enrollExpiresAt } } },
        select: { id: true },
      });
      return { userId: user.id, created: true };
    });
  }

  async setPendingTotp(userId: string, sealedSecret: string): Promise<void> {
    await this.prisma.staffCredential.update({
      where: { userId },
      data: { totpSecretEnc: sealedSecret, totpEnabledAt: null, totpLastStep: null },
    });
  }

  async completeEnrollment(
    userId: string,
    enrollTokenHash: string,
    data: { passwordHash: string; totpStep: number; at: Date },
  ): Promise<boolean> {
    const { count } = await this.prisma.staffCredential.updateMany({
      where: { userId, enrollTokenHash },
      data: {
        passwordHash: data.passwordHash,
        passwordChangedAt: data.at,
        totpEnabledAt: data.at,
        totpLastStep: data.totpStep,
        enrollTokenHash: null,
        enrollExpiresAt: null,
        failedAttempts: 0,
        lockedUntil: null,
      },
    });
    return count === 1;
  }

  async registerFailure(userId: string, maxAttempts: number, lockUntil: Date): Promise<{ locked: boolean }> {
    const { failedAttempts } = await this.prisma.staffCredential.update({
      where: { userId },
      data: { failedAttempts: { increment: 1 } },
      select: { failedAttempts: true },
    });
    if (failedAttempts < maxAttempts) return { locked: false };
    // Only the request that crossed the threshold restarts the count; concurrent ones see count 0.
    const { count } = await this.prisma.staffCredential.updateMany({
      where: { userId, failedAttempts: { gte: maxAttempts } },
      data: { failedAttempts: 0, lockedUntil: lockUntil },
    });
    return { locked: count > 0 };
  }

  async resetFailures(userId: string): Promise<void> {
    await this.prisma.staffCredential.update({ where: { userId }, data: { failedAttempts: 0, lockedUntil: null } });
  }

  async acceptTotpStep(userId: string, step: number): Promise<boolean> {
    const { count } = await this.prisma.staffCredential.updateMany({
      where: { userId, OR: [{ totpLastStep: null }, { totpLastStep: { lt: step } }] },
      data: { totpLastStep: step },
    });
    return count === 1;
  }

  async updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
    await this.prisma.staffCredential.update({ where: { userId }, data: { passwordHash } });
  }
}

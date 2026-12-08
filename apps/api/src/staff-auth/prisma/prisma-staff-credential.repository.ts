import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { NewStaff, StaffCredentialRecord, StaffCredentialRepository } from '../staff-credential.repository';

const SELECT = {
  id: true,
  userId: true,
  email: true,
  passwordHash: true,
  passwordChangedAt: true,
  totpSecretEnc: true,
  totpEnabledAt: true,
  totpLastStep: true,
  mustChangePassword: true,
  failedAttempts: true,
  lockedUntil: true,
  user: { select: { id: true, role: true, status: true, fullName: true } },
} as const;

type Row = Omit<StaffCredentialRecord, 'totpLastStep'> & { totpLastStep: bigint | null };

function toRecord(r: Row | null): StaffCredentialRecord | null {
  return r ? { ...r, totpLastStep: r.totpLastStep === null ? null : Number(r.totpLastStep) } : null;
}

@Injectable()
export class PrismaStaffCredentialRepository extends StaffCredentialRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findByEmail(email: string): Promise<StaffCredentialRecord | null> {
    return toRecord(await this.prisma.staffCredential.findUnique({ where: { email }, select: SELECT }));
  }

  async findByUserId(userId: string): Promise<StaffCredentialRecord | null> {
    return toRecord(await this.prisma.staffCredential.findUnique({ where: { userId }, select: SELECT }));
  }

  async createStaff(d: NewStaff): Promise<{ userId: string }> {
    const user = await this.prisma.user.create({
      data: {
        fullName: d.fullName,
        role: d.role,
        staffCredential: { create: { email: d.email, passwordHash: d.passwordHash, passwordChangedAt: d.at } },
        staffUnits: { create: d.unitIds.map((unitId) => ({ unitId })) },
      },
      select: { id: true },
    });
    return { userId: user.id };
  }

  async registerFailure(id: string, at: Date, max: number, lockMs: number): Promise<{ locked: boolean }> {
    // Single statement: concurrent failures cannot skip the lock.
    const rows = await this.prisma.$queryRaw<{ locked: boolean }[]>`
      UPDATE staff_credentials SET
        failed_attempts = CASE WHEN failed_attempts + 1 >= ${max} THEN 0 ELSE failed_attempts + 1 END,
        locked_until    = CASE WHEN failed_attempts + 1 >= ${max} THEN ${new Date(at.getTime() + lockMs)} ELSE locked_until END,
        updated_at      = ${at}
      WHERE id = ${id}::uuid
      RETURNING (locked_until IS NOT NULL AND locked_until > ${at}) AS locked`;
    return { locked: rows[0]?.locked ?? false };
  }

  async recordSuccessfulLogin(id: string, at: Date): Promise<void> {
    await this.prisma.staffCredential.update({
      where: { id },
      data: { failedAttempts: 0, lockedUntil: null, lastLoginAt: at },
    });
  }

  async setPendingTotp(id: string, sealedSecret: string): Promise<boolean> {
    const { count } = await this.prisma.staffCredential.updateMany({
      where: { id, totpEnabledAt: null },
      data: { totpSecretEnc: sealedSecret },
    });
    return count === 1;
  }

  async enableTotp(id: string, step: number, at: Date, recoveryCodeHashes: string[]): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.staffCredential.updateMany({
        where: { id, totpEnabledAt: null, totpSecretEnc: { not: null } },
        data: { totpEnabledAt: at, totpLastStep: BigInt(step) },
      });
      if (count !== 1) return false;
      await tx.staffRecoveryCode.deleteMany({ where: { credentialId: id } });
      await tx.staffRecoveryCode.createMany({ data: recoveryCodeHashes.map((codeHash) => ({ credentialId: id, codeHash })) });
      return true;
    });
  }

  async advanceTotpStep(id: string, step: number): Promise<boolean> {
    const s = BigInt(step);
    const { count } = await this.prisma.staffCredential.updateMany({
      where: { id, OR: [{ totpLastStep: null }, { totpLastStep: { lt: s } }] },
      data: { totpLastStep: s },
    });
    return count === 1;
  }

  async consumeRecoveryCode(id: string, codeHash: string, at: Date): Promise<boolean> {
    const { count } = await this.prisma.staffRecoveryCode.updateMany({
      where: { credentialId: id, codeHash, usedAt: null },
      data: { usedAt: at },
    });
    return count === 1;
  }

  async replaceRecoveryCodes(id: string, codeHashes: string[]): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.staffRecoveryCode.deleteMany({ where: { credentialId: id } }),
      this.prisma.staffRecoveryCode.createMany({ data: codeHashes.map((codeHash) => ({ credentialId: id, codeHash })) }),
    ]);
  }

  countUnusedRecoveryCodes(id: string): Promise<number> {
    return this.prisma.staffRecoveryCode.count({ where: { credentialId: id, usedAt: null } });
  }

  async setPassword(id: string, passwordHash: string, at: Date): Promise<void> {
    await this.prisma.staffCredential.update({ where: { id }, data: { passwordHash, passwordChangedAt: at, mustChangePassword: false } });
  }
}

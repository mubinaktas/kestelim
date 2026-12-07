import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { OtpRecord, OtpRepository } from '../auth.repositories';

@Injectable()
export class PrismaOtpRepository extends OtpRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  create(data: { phoneE164: string; codeHash: string; expiresAt: Date; ip: string | null }): Promise<OtpRecord> {
    return this.prisma.otpRequest.create({ data });
  }

  countCreatedSince(filter: { phoneE164?: string; ip?: string }, since: Date): Promise<number> {
    return this.prisma.otpRequest.count({
      where: { ...filter, createdAt: { gte: since } },
    });
  }

  findLatestUsable(phoneE164: string): Promise<OtpRecord | null> {
    return this.prisma.otpRequest.findFirst({
      where: { phoneE164, consumedAt: null, invalidatedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async invalidateUsable(phoneE164: string, at: Date): Promise<void> {
    await this.prisma.otpRequest.updateMany({
      where: { phoneE164, consumedAt: null, invalidatedAt: null },
      data: { invalidatedAt: at },
    });
  }

  async registerAttempt(id: string, maxAttempts: number): Promise<number | null> {
    // Single conditional UPDATE → safe under concurrent verification attempts.
    const rows = await this.prisma.$queryRaw<{ attempts: number }[]>`
      UPDATE otp_requests
         SET attempts = attempts + 1, updated_at = now()
       WHERE id = ${id}::uuid
         AND attempts < ${maxAttempts}
         AND consumed_at IS NULL
         AND invalidated_at IS NULL
      RETURNING attempts`;
    return rows.length > 0 ? rows[0].attempts : null;
  }

  async consume(id: string, at: Date): Promise<boolean> {
    const { count } = await this.prisma.otpRequest.updateMany({
      where: { id, consumedAt: null, invalidatedAt: null },
      data: { consumedAt: at },
    });
    return count === 1;
  }
}

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UserRepository } from '../auth.repositories';
import { AuthUser, DeviceInfo } from '../auth.types';

const AUTH_USER_SELECT = { id: true, role: true, status: true, kvkkConsentAt: true, kvkkVersion: true } as const;

@Injectable()
export class PrismaUserRepository extends UserRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findOrCreateByPhone(phoneE164: string): Promise<{ user: AuthUser; created: boolean }> {
    const existing = await this.prisma.user.findUnique({ where: { phoneE164 }, select: AUTH_USER_SELECT });
    if (existing) return { user: existing, created: false };

    // Upsert covers the race where two verifications for a brand-new number land together.
    const user = await this.prisma.user.upsert({
      where: { phoneE164 },
      create: { phoneE164 },
      update: {},
      select: AUTH_USER_SELECT,
    });
    return { user, created: true };
  }

  findById(id: string): Promise<AuthUser | null> {
    return this.prisma.user.findUnique({ where: { id }, select: AUTH_USER_SELECT });
  }

  async upsertDevice(userId: string, device: DeviceInfo, at: Date): Promise<{ id: string }> {
    const data = {
      platform: device.platform,
      appVersion: device.appVersion ?? null,
      model: device.model ?? null,
      fcmToken: device.fcmToken ?? null,
      lastSeenAt: at,
    };
    return this.prisma.device.upsert({
      where: { userId_installationId: { userId, installationId: device.installationId } },
      create: { userId, installationId: device.installationId, ...data },
      update: data,
      select: { id: true },
    });
  }

  async recordLogin(userId: string, at: Date): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { lastLoginAt: at } });
  }
}

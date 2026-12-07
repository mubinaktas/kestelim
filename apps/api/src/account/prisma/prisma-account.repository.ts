import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  AccountRepository,
  DeviceRecord,
  DeviceRegistration,
  ProfileRecord,
} from '../account.repository';

@Injectable()
export class PrismaAccountRepository extends AccountRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findProfile(userId: string): Promise<ProfileRecord | null> {
    const u = await this.prisma.user.findFirst({
      where: { id: userId, status: 'ACTIVE' },
      select: {
        id: true,
        phoneE164: true,
        fullName: true,
        role: true,
        kvkkVersion: true,
        kvkkConsentAt: true,
        notifPrefs: true,
        createdAt: true,
        neighborhood: { select: { id: true, name: true } },
      },
    });
    return u ?? null;
  }

  async neighborhoodExists(id: string): Promise<boolean> {
    return (await this.prisma.neighborhood.count({ where: { id } })) > 0;
  }

  async updateProfile(userId: string, data: { fullName?: string; neighborhoodId?: string | null }): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data });
  }

  async recordKvkkConsent(userId: string, version: string, at: Date): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { kvkkVersion: version, kvkkConsentAt: at } });
  }

  async setNotificationPrefs(userId: string, prefs: Record<string, boolean>): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { notifPrefs: prefs } });
  }

  async registerDevice(userId: string, d: DeviceRegistration, at: Date): Promise<{ id: string }> {
    return this.prisma.$transaction(async (tx) => {
      if (d.fcmToken) {
        await tx.device.updateMany({
          where: { fcmToken: d.fcmToken, NOT: { userId, installationId: d.installationId } },
          data: { fcmToken: null },
        });
      }
      const data = { platform: d.platform, fcmToken: d.fcmToken, appVersion: d.appVersion, model: d.model, lastSeenAt: at };
      return tx.device.upsert({
        where: { userId_installationId: { userId, installationId: d.installationId } },
        create: { userId, installationId: d.installationId, ...data },
        update: data,
        select: { id: true },
      });
    });
  }

  async listDevices(userId: string): Promise<DeviceRecord[]> {
    const rows = await this.prisma.device.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });
    return rows.map((r) => ({
      id: r.id,
      installationId: r.installationId,
      platform: r.platform,
      appVersion: r.appVersion,
      model: r.model,
      hasPushToken: r.fcmToken !== null,
      lastSeenAt: r.lastSeenAt,
      createdAt: r.createdAt,
    }));
  }

  async markDeleted(userId: string, at: Date): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findFirst({ where: { id: userId, status: 'ACTIVE' }, select: { phoneE164: true } });
      if (!user) return false;
      const updated = await tx.user.updateMany({
        where: { id: userId, status: 'ACTIVE' },
        data: { status: 'DELETED', deletedAt: at, deletedPhoneE164: user.phoneE164, phoneE164: null },
      });
      if (updated.count !== 1) return false;
      await tx.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: at } });
      await tx.device.deleteMany({ where: { userId } });
      return true;
    });
  }

  async findDueForAnonymization(deletedBefore: Date, limit: number): Promise<string[]> {
    const rows = await this.prisma.user.findMany({
      where: { status: 'DELETED', anonymizedAt: null, deletedAt: { lte: deletedBefore } },
      select: { id: true },
      orderBy: { deletedAt: 'asc' },
      take: limit,
    });
    return rows.map((r) => r.id);
  }

  async anonymize(userId: string, at: Date): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.user.updateMany({
        where: { id: userId, status: 'DELETED', anonymizedAt: null },
        data: {
          phoneE164: null,
          deletedPhoneE164: null,
          fullName: null,
          neighborhoodId: null,
          notifPrefs: {},
          kvkkVersion: null,
          kvkkConsentAt: null,
          lastLoginAt: null,
          anonymizedAt: at,
        },
      }),
      this.prisma.refreshToken.deleteMany({ where: { userId } }),
      this.prisma.device.deleteMany({ where: { userId } }),
    ]);
  }

  async purgeOtpRequests(createdBefore: Date): Promise<number> {
    const { count } = await this.prisma.otpRequest.deleteMany({ where: { createdAt: { lt: createdBefore } } });
    return count;
  }
}

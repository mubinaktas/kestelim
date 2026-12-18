import { randomUUID } from 'node:crypto';
import type { Role } from '../../auth/auth.types';
import { AccountRepository, ActivityExport, DeviceRecord, DeviceRegistration, ProfileRecord } from '../account.repository';

export interface FakeUser {
  id: string;
  phoneE164: string | null;
  fullName: string | null;
  neighborhoodId: string | null;
  role: Role;
  status: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
  kvkkVersion: string | null;
  kvkkConsentAt: Date | null;
  notifPrefs: unknown;
  createdAt: Date;
  deletedAt: Date | null;
  deletedPhoneE164: string | null;
  anonymizedAt: Date | null;
  refreshTokensRevoked: boolean;
}

/** In-memory twin of PrismaAccountRepository for service and HTTP tests. */
export class InMemoryAccountRepository extends AccountRepository {
  readonly users = new Map<string, FakeUser>();
  readonly neighborhoods = new Map<string, string>();
  readonly devices: (DeviceRegistration & { id: string; userId: string; lastSeenAt: Date; createdAt: Date })[] = [];
  otpRows: { createdAt: Date }[] = [];

  addUser(partial: Partial<FakeUser> & { id?: string } = {}): FakeUser {
    const u: FakeUser = {
      id: randomUUID(),
      phoneE164: '+905320000000',
      fullName: null,
      neighborhoodId: null,
      role: 'CITIZEN',
      status: 'ACTIVE',
      kvkkVersion: null,
      kvkkConsentAt: null,
      notifPrefs: {},
      createdAt: new Date('2026-12-01T00:00:00Z'),
      deletedAt: null,
      deletedPhoneE164: null,
      anonymizedAt: null,
      refreshTokensRevoked: false,
      ...partial,
    };
    this.users.set(u.id, u);
    return u;
  }

  findProfile(userId: string): Promise<ProfileRecord | null> {
    const u = this.users.get(userId);
    if (!u || u.status !== 'ACTIVE') return Promise.resolve(null);
    const n = u.neighborhoodId ? { id: u.neighborhoodId, name: this.neighborhoods.get(u.neighborhoodId) ?? '' } : null;
    return Promise.resolve({
      id: u.id,
      phoneE164: u.phoneE164,
      fullName: u.fullName,
      neighborhood: n,
      role: u.role,
      kvkkVersion: u.kvkkVersion,
      kvkkConsentAt: u.kvkkConsentAt,
      notifPrefs: u.notifPrefs,
      createdAt: u.createdAt,
    });
  }

  neighborhoodExists(id: string): Promise<boolean> {
    return Promise.resolve(this.neighborhoods.has(id));
  }

  updateProfile(userId: string, data: { fullName?: string; neighborhoodId?: string | null }): Promise<void> {
    Object.assign(this.mustGet(userId), data);
    return Promise.resolve();
  }

  recordKvkkConsent(userId: string, version: string, at: Date): Promise<void> {
    Object.assign(this.mustGet(userId), { kvkkVersion: version, kvkkConsentAt: at });
    return Promise.resolve();
  }

  setNotificationPrefs(userId: string, prefs: Record<string, boolean>): Promise<void> {
    this.mustGet(userId).notifPrefs = prefs;
    return Promise.resolve();
  }

  registerDevice(userId: string, d: DeviceRegistration, at: Date): Promise<{ id: string }> {
    if (d.fcmToken) {
      for (const other of this.devices) {
        if (other.fcmToken === d.fcmToken && !(other.userId === userId && other.installationId === d.installationId)) {
          other.fcmToken = null;
        }
      }
    }
    const existing = this.devices.find((x) => x.userId === userId && x.installationId === d.installationId);
    if (existing) {
      Object.assign(existing, d, { lastSeenAt: at });
      return Promise.resolve({ id: existing.id });
    }
    const row = { id: randomUUID(), userId, ...d, lastSeenAt: at, createdAt: at };
    this.devices.push(row);
    return Promise.resolve({ id: row.id });
  }

  listDevices(userId: string): Promise<DeviceRecord[]> {
    return Promise.resolve(
      this.devices
        .filter((d) => d.userId === userId)
        .map((d) => ({
          id: d.id,
          installationId: d.installationId,
          platform: d.platform,
          appVersion: d.appVersion,
          model: d.model,
          hasPushToken: d.fcmToken !== null,
          lastSeenAt: d.lastSeenAt,
          createdAt: d.createdAt,
        })),
    );
  }

  markDeleted(userId: string, at: Date): Promise<boolean> {
    const u = this.users.get(userId);
    if (!u || u.status !== 'ACTIVE') return Promise.resolve(false);
    Object.assign(u, { status: 'DELETED', deletedAt: at, deletedPhoneE164: u.phoneE164, phoneE164: null, refreshTokensRevoked: true });
    this.removeDevices(userId);
    return Promise.resolve(true);
  }

  findDueForAnonymization(deletedBefore: Date, limit: number): Promise<string[]> {
    return Promise.resolve(
      [...this.users.values()]
        .filter((u) => u.status === 'DELETED' && !u.anonymizedAt && u.deletedAt && u.deletedAt <= deletedBefore)
        .slice(0, limit)
        .map((u) => u.id),
    );
  }

  anonymize(userId: string, at: Date): Promise<void> {
    const u = this.users.get(userId);
    if (u && u.status === 'DELETED' && !u.anonymizedAt) {
      Object.assign(u, {
        phoneE164: null,
        deletedPhoneE164: null,
        fullName: null,
        neighborhoodId: null,
        notifPrefs: {},
        kvkkVersion: null,
        kvkkConsentAt: null,
        anonymizedAt: at,
      });
      this.removeDevices(userId);
    }
    return Promise.resolve();
  }

  exportActivity(): Promise<ActivityExport> {
    return Promise.resolve({
      appointments: [],
      libraryReservations: [],
      complaints: [],
      complaintSupports: [],
      libraryEventRegistrations: [],
      lostFoundPosts: [],
      lostFoundReports: [],
      photoContestEntries: [],
      photoContestVotes: [],
    });
  }

  /** Expiry times of refresh-token rows (the tests only need the purge rule). */
  refreshTokenExpiries: Date[] = [];

  purgeExpiredRefreshTokens(expiredBefore: Date): Promise<number> {
    const before = this.refreshTokenExpiries.length;
    this.refreshTokenExpiries = this.refreshTokenExpiries.filter((e) => e >= expiredBefore);
    return Promise.resolve(before - this.refreshTokenExpiries.length);
  }

  purgeOtpRequests(createdBefore: Date): Promise<number> {
    const before = this.otpRows.length;
    this.otpRows = this.otpRows.filter((r) => r.createdAt >= createdBefore);
    return Promise.resolve(before - this.otpRows.length);
  }

  private removeDevices(userId: string): void {
    for (let i = this.devices.length - 1; i >= 0; i--) if (this.devices[i].userId === userId) this.devices.splice(i, 1);
  }

  private mustGet(id: string): FakeUser {
    const u = this.users.get(id);
    if (!u) throw new Error(`no user ${id}`);
    return u;
  }
}

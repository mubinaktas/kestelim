import { randomUUID } from 'node:crypto';
import { Clock } from '../../common/clock';
import { SmsMessage, SmsProvider } from '../../sms/sms-provider';
import {
  OtpRecord,
  OtpRepository,
  RefreshTokenRecord,
  RefreshTokenRepository,
  SessionAudience,
  UserRepository,
} from '../auth.repositories';
import { AuthConfig, AuthUser, DeviceInfo } from '../auth.types';

/** Test doubles mirroring the atomic semantics of the Prisma repositories. */

export class FakeClock extends Clock {
  constructor(private current = new Date('2026-12-07T09:00:00.000Z')) {
    super();
  }
  now(): Date {
    return new Date(this.current);
  }
  advanceSeconds(seconds: number): void {
    this.current = new Date(this.current.getTime() + seconds * 1000);
  }
}

export class InMemoryOtpRepository extends OtpRepository {
  readonly rows: OtpRecord[] = [];
  constructor(private readonly clock: Clock) {
    super();
  }

  create(data: { phoneE164: string; codeHash: string; expiresAt: Date; ip: string | null }): Promise<OtpRecord> {
    const row: OtpRecord = {
      id: randomUUID(),
      attempts: 0,
      consumedAt: null,
      invalidatedAt: null,
      createdAt: this.clock.now(),
      ...data,
    };
    this.rows.push(row);
    return Promise.resolve({ ...row });
  }

  countCreatedSince(filter: { phoneE164?: string; ip?: string }, since: Date): Promise<number> {
    return Promise.resolve(
      this.rows.filter(
        (r) =>
          r.createdAt.getTime() >= since.getTime() &&
          (filter.phoneE164 === undefined || r.phoneE164 === filter.phoneE164) &&
          (filter.ip === undefined || r.ip === filter.ip),
      ).length,
    );
  }

  findLatestUsable(phoneE164: string): Promise<OtpRecord | null> {
    const usable = this.rows.filter((r) => r.phoneE164 === phoneE164 && !r.consumedAt && !r.invalidatedAt);
    const latest = usable[usable.length - 1];
    return Promise.resolve(latest ? { ...latest } : null);
  }

  invalidateUsable(phoneE164: string, at: Date): Promise<void> {
    for (const r of this.rows) {
      if (r.phoneE164 === phoneE164 && !r.consumedAt && !r.invalidatedAt) r.invalidatedAt = at;
    }
    return Promise.resolve();
  }

  registerAttempt(id: string, maxAttempts: number): Promise<number | null> {
    const r = this.rows.find((x) => x.id === id);
    if (!r || r.consumedAt || r.invalidatedAt || r.attempts >= maxAttempts) return Promise.resolve(null);
    r.attempts += 1;
    return Promise.resolve(r.attempts);
  }

  consume(id: string, at: Date): Promise<boolean> {
    const r = this.rows.find((x) => x.id === id);
    if (!r || r.consumedAt || r.invalidatedAt) return Promise.resolve(false);
    r.consumedAt = at;
    return Promise.resolve(true);
  }
}

export class InMemoryRefreshTokenRepository extends RefreshTokenRepository {
  readonly rows: RefreshTokenRecord[] = [];
  constructor(private readonly clock: Clock) {
    super();
  }

  create(data: {
    userId: string;
    deviceId: string | null;
    familyId: string;
    audience: SessionAudience;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<RefreshTokenRecord> {
    const row: RefreshTokenRecord = { id: randomUUID(), revokedAt: null, createdAt: this.clock.now(), ...data };
    this.rows.push(row);
    return Promise.resolve({ ...row });
  }

  findByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const r = this.rows.find((x) => x.tokenHash === tokenHash);
    return Promise.resolve(r ? { ...r } : null);
  }

  revokeIfActive(id: string, at: Date): Promise<boolean> {
    const r = this.rows.find((x) => x.id === id);
    if (!r || r.revokedAt) return Promise.resolve(false);
    r.revokedAt = at;
    return Promise.resolve(true);
  }

  revokeFamily(familyId: string, at: Date): Promise<number> {
    let n = 0;
    for (const r of this.rows) {
      if (r.familyId === familyId && !r.revokedAt) {
        r.revokedAt = at;
        n += 1;
      }
    }
    return Promise.resolve(n);
  }

  revokeAllForUser(userId: string, audience: SessionAudience, at: Date, exceptFamilyId?: string): Promise<number> {
    let n = 0;
    for (const r of this.rows) {
      if (r.userId === userId && r.audience === audience && !r.revokedAt && r.familyId !== exceptFamilyId) {
        r.revokedAt = at;
        n += 1;
      }
    }
    return Promise.resolve(n);
  }
}

export class InMemoryUserRepository extends UserRepository {
  readonly users = new Map<string, AuthUser & { phoneE164: string; lastLoginAt: Date | null }>();
  readonly devices: (DeviceInfo & { id: string; userId: string })[] = [];

  findOrCreateByPhone(phoneE164: string): Promise<{ user: AuthUser; created: boolean }> {
    const existing = [...this.users.values()].find((u) => u.phoneE164 === phoneE164);
    if (existing) return Promise.resolve({ user: toAuthUser(existing), created: false });
    const user = {
      id: randomUUID(),
      phoneE164,
      role: 'CITIZEN' as const,
      status: 'ACTIVE' as const,
      kvkkConsentAt: null,
      kvkkVersion: null,
      lastLoginAt: null,
    };
    this.users.set(user.id, user);
    return Promise.resolve({ user: toAuthUser(user), created: true });
  }

  findById(id: string): Promise<AuthUser | null> {
    const u = this.users.get(id);
    return Promise.resolve(u ? toAuthUser(u) : null);
  }

  upsertDevice(userId: string, device: DeviceInfo): Promise<{ id: string }> {
    const existing = this.devices.find((d) => d.userId === userId && d.installationId === device.installationId);
    if (existing) {
      Object.assign(existing, device);
      return Promise.resolve({ id: existing.id });
    }
    const row = { id: randomUUID(), userId, ...device };
    this.devices.push(row);
    return Promise.resolve({ id: row.id });
  }

  recordLogin(userId: string, at: Date): Promise<void> {
    const u = this.users.get(userId);
    if (u) u.lastLoginAt = at;
    return Promise.resolve();
  }
}

function toAuthUser(u: AuthUser): AuthUser {
  return { id: u.id, role: u.role, status: u.status, kvkkConsentAt: u.kvkkConsentAt, kvkkVersion: u.kvkkVersion };
}

/** Captures outgoing SMS; can be switched to fail. */
export class RecordingSmsProvider extends SmsProvider {
  readonly name = 'recording';
  readonly sent: SmsMessage[] = [];
  fail = false;

  send(message: SmsMessage): Promise<void> {
    if (this.fail) return Promise.reject(new Error('vendor down'));
    this.sent.push(message);
    return Promise.resolve();
  }

  /** Extracts the 6-digit code from the most recent SMS. */
  lastCode(): string {
    const body = this.sent[this.sent.length - 1]?.body ?? '';
    const match = /(\d{6})/.exec(body);
    if (!match) throw new Error('no OTP SMS captured');
    return match[1];
  }
}

export const TEST_AUTH_CONFIG: AuthConfig = {
  otpPepper: 'test-pepper-test-pepper-test-pepper-0001',
  otpTtlSeconds: 300,
  otpMaxAttempts: 5,
  otpMaxPerPhonePerHour: 5,
  otpMaxPerIpPerHour: 20,
  accessTokenTtlSeconds: 900,
  refreshTokenTtlDays: 30,
  kvkkNoticeVersion: '1.0',
  staffAccessTokenTtlSeconds: 600,
  staffRefreshTokenTtlHours: 12,
};

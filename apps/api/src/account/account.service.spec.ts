import { InMemoryAuditRepository } from '../audit/audit.repository';
import { AuditService } from '../audit/audit.service';
import { FakeClock, TEST_AUTH_CONFIG } from '../auth/testing/in-memory-repositories';
import { ApiError } from '../common/api-error';
import { AccountService } from './account.service';
import { RetentionService } from './retention.service';
import { InMemoryAccountRepository } from './testing/in-memory-account.repository';

const NEIGHBORHOOD = '00000000-0000-7000-8000-000000000001';

function setup() {
  const clock = new FakeClock(new Date('2026-12-07T09:00:00Z'));
  const repo = new InMemoryAccountRepository();
  repo.neighborhoods.set(NEIGHBORHOOD, '[ÖRNEK] Mahalle');
  const auditRepo = new InMemoryAuditRepository();
  const audit = new AuditService(auditRepo);
  const service = new AccountService(repo, audit, clock, TEST_AUTH_CONFIG);
  const retention = new RetentionService(repo, audit, clock, { anonymizeAfterDays: 30, otpRetentionHours: 24, refreshTokenPurgeAfterDays: 30, batchSize: 2 });
  return { clock, repo, auditRepo, service, retention };
}

const META = { ip: '10.0.0.1', userAgent: 'test' };

async function expectCode(promise: Promise<unknown>, code: string): Promise<void> {
  await expect(promise).rejects.toBeInstanceOf(ApiError);
  await promise.catch((e: ApiError) => expect(e.code).toBe(code));
}

describe('AccountService', () => {

  describe('profile', () => {
    it('returns the profile with KVKK status and default notification settings', async () => {
      const { repo, service } = setup();
      const u = repo.addUser({ phoneE164: '+905321234567' });
      const p = await service.getProfile(u.id);
      expect(p).toMatchObject({
        id: u.id,
        phone: '+905321234567',
        fullName: null,
        neighborhood: null,
        kvkk: { currentVersion: '1.0', acceptedVersion: null, acceptedAt: null, consentRequired: true },
        notificationSettings: { appointmentReminders: true, complaintUpdates: true, announcements: false, emergency: true },
      });
    });

    it('updates name (normalized spaces) and neighborhood, and can clear the neighborhood', async () => {
      const { repo, service } = setup();
      const u = repo.addUser();
      let p = await service.updateProfile(u.id, { fullName: '  Ayşe   Yılmaz ', neighborhoodId: NEIGHBORHOOD });
      expect(p.fullName).toBe('Ayşe Yılmaz');
      expect(p.neighborhood).toEqual({ id: NEIGHBORHOOD, name: '[ÖRNEK] Mahalle' });
      p = await service.updateProfile(u.id, { neighborhoodId: null });
      expect(p.neighborhood).toBeNull();
      expect(p.fullName).toBe('Ayşe Yılmaz');
    });

    it('rejects an unknown neighborhood', async () => {
      const { repo, service } = setup();
      const u = repo.addUser();
      await expectCode(
        service.updateProfile(u.id, { neighborhoodId: '00000000-0000-7000-8000-000000000999' }),
        'NEIGHBORHOOD_NOT_FOUND',
      );
    });

    it('deleted or suspended accounts have no profile (404)', async () => {
      const { repo, service } = setup();
      const deleted = repo.addUser({ status: 'DELETED' });
      const suspended = repo.addUser({ status: 'SUSPENDED' });
      await expectCode(service.getProfile(deleted.id), 'NOT_FOUND');
      await expectCode(service.updateProfile(suspended.id, { fullName: 'Ali' }), 'NOT_FOUND');
    });
  });

  describe('KVKK consent (versioned)', () => {
    it('records the accepted version and time, and audits it', async () => {
      const { repo, service, auditRepo } = setup();
      const u = repo.addUser();
      const p = await service.acceptKvkk(u.id, '1.0', META);
      expect(p.kvkk).toEqual({
        currentVersion: '1.0',
        acceptedVersion: '1.0',
        acceptedAt: '2026-12-07T09:00:00.000Z',
        consentRequired: false,
      });
      expect(auditRepo.entries[0]).toMatchObject({ action: 'KVKK_CONSENT_GIVEN', actorId: u.id, diff: { version: '1.0' } });
    });

    it('refuses an outdated version with 409 and the current version', async () => {
      const { repo, service } = setup();
      const u = repo.addUser();
      await service.acceptKvkk(u.id, '0.9', META).catch((e: ApiError) => {
        expect(e.code).toBe('KVKK_VERSION_MISMATCH');
        expect(e.getStatus()).toBe(409);
        expect(e.details).toEqual({ currentVersion: '1.0' });
      });
      expect(repo.users.get(u.id)?.kvkkVersion).toBeNull();
    });

    it('asks again when the notice version changes', async () => {
      const { repo, service } = setup();
      const u = repo.addUser({ kvkkVersion: '0.9', kvkkConsentAt: new Date('2026-01-01T00:00:00Z') });
      expect((await service.getProfile(u.id)).kvkk.consentRequired).toBe(true);
    });
  });

  describe('notification settings', () => {
    it('stores exactly the known topics; emergency stays on', async () => {
      const { repo, service } = setup();
      const u = repo.addUser();
      const s = await service.setNotificationSettings(u.id, {
        appointmentReminders: false,
        complaintUpdates: true,
        announcements: true,
        outages: true,
        events: false,
        marketDay: true,
        pharmacyMorning: false,
        emergency: false,
        injected: true,
      });
      expect(s).toEqual({
        appointmentReminders: false,
        complaintUpdates: true,
        announcements: true,
        outages: true,
        events: false,
        marketDay: true,
        pharmacyMorning: false,
        emergency: true,
      });
      expect(repo.users.get(u.id)?.notifPrefs).not.toHaveProperty('injected');
      expect(await service.getNotificationSettings(u.id)).toEqual(s);
    });

    it('tolerates garbage in the stored JSON', async () => {
      const { repo, service } = setup();
      const u = repo.addUser({ notifPrefs: { announcements: 'yes', marketDay: true } });
      const s = await service.getNotificationSettings(u.id);
      expect(s.announcements).toBe(false);
      expect(s.marketDay).toBe(true);
    });
  });

  describe('devices', () => {
    const dev = (installationId: string, fcmToken: string | null) => ({
      installationId,
      platform: 'ANDROID' as const,
      fcmToken,
      appVersion: '0.1.0',
      model: null,
    });

    it('upserts per install and moves a push token away from another account', async () => {
      const { repo, service } = setup();
      const a = repo.addUser();
      const b = repo.addUser({ phoneE164: '+905320000001' });
      const first = await service.registerDevice(a.id, dev('install-0001', 'tok-1'));
      const again = await service.registerDevice(a.id, dev('install-0001', 'tok-2'));
      expect(again.id).toBe(first.id);

      await service.registerDevice(b.id, dev('install-0002', 'tok-2'));
      expect(repo.devices.find((d) => d.userId === a.id)?.fcmToken).toBeNull();
      expect(repo.devices.find((d) => d.userId === b.id)?.fcmToken).toBe('tok-2');
    });
  });

  describe('account deletion and retention (KVKK)', () => {
    it('deletes: status DELETED, tokens revoked, devices gone, number freed, audited', async () => {
      const { repo, service, auditRepo } = setup();
      const u = repo.addUser({ phoneE164: '+905321234567', fullName: 'Ayşe' });
      await service.registerDevice(u.id, {
        installationId: 'install-0001',
        platform: 'IOS',
        fcmToken: 'tok',
        appVersion: null,
        model: null,
      });

      await service.deleteAccount(u.id, META);

      const stored = repo.users.get(u.id);
      expect(stored).toMatchObject({
        status: 'DELETED',
        phoneE164: null,
        deletedPhoneE164: '+905321234567',
        refreshTokensRevoked: true,
        anonymizedAt: null,
      });
      expect(repo.devices).toHaveLength(0);
      expect(auditRepo.entries.map((e) => e.action)).toContain('ACCOUNT_DELETED');
      await expectCode(service.getProfile(u.id), 'NOT_FOUND');
      await expectCode(service.deleteAccount(u.id, META), 'NOT_FOUND');
    });

    it('anonymizes 30 days after deletion — not a minute earlier — and only once', async () => {
      const { repo, service, retention, clock, auditRepo } = setup();
      const u = repo.addUser({ phoneE164: '+905321234567', fullName: 'Ayşe', neighborhoodId: NEIGHBORHOOD });
      await service.deleteAccount(u.id, META);

      clock.advanceSeconds(30 * 86400 - 60);
      expect(await retention.run()).toMatchObject({ anonymized: 0 });
      expect(repo.users.get(u.id)?.deletedPhoneE164).toBe('+905321234567');

      clock.advanceSeconds(60);
      expect(await retention.run()).toMatchObject({ anonymized: 1 });
      expect(repo.users.get(u.id)).toMatchObject({
        phoneE164: null,
        deletedPhoneE164: null,
        fullName: null,
        neighborhoodId: null,
        kvkkVersion: null,
        anonymizedAt: clock.now(),
      });
      expect(auditRepo.entries.filter((e) => e.action === 'ACCOUNT_ANONYMIZED')).toHaveLength(1);

      expect(await retention.run()).toMatchObject({ anonymized: 0 });
    });

    it('processes more than one batch and leaves active accounts alone', async () => {
      const { repo, retention } = setup();
      const deletedAt = new Date('2026-10-01T00:00:00Z');
      for (let i = 0; i < 5; i++) repo.addUser({ status: 'DELETED', deletedAt, fullName: `x${i}` });
      const active = repo.addUser({ fullName: 'Aktif' });
      expect(await retention.run()).toMatchObject({ anonymized: 5 });
      expect(repo.users.get(active.id)?.fullName).toBe('Aktif');
    });

    it('purges refresh-token rows only 30 days after they expired (K-110)', async () => {
      const { repo, retention, clock } = setup();
      const now = clock.now().getTime();
      repo.refreshTokenExpiries = [new Date(now - 31 * 86_400_000), new Date(now - 29 * 86_400_000), new Date(now + 86_400_000)];
      expect(await retention.run()).toMatchObject({ refreshTokensPurged: 1 });
      expect(repo.refreshTokenExpiries).toHaveLength(2);
      expect(await retention.run()).toMatchObject({ refreshTokensPurged: 0 });
    });

    it('purges OTP rows older than 24 hours', async () => {
      const { repo, retention, clock } = setup();
      const now = clock.now().getTime();
      repo.otpRows = [{ createdAt: new Date(now - 25 * 3600_000) }, { createdAt: new Date(now - 23 * 3600_000) }];
      expect(await retention.run()).toMatchObject({ otpPurged: 1 });
      expect(repo.otpRows).toHaveLength(1);
    });
  });

  describe('export', () => {
    it('contains the account, consent, settings and devices but no push token', async () => {
      const { repo, service, auditRepo } = setup();
      const u = repo.addUser({ phoneE164: '+905321234567', fullName: 'Ayşe' });
      await service.acceptKvkk(u.id, '1.0', META);
      await service.registerDevice(u.id, {
        installationId: 'install-0001',
        platform: 'ANDROID',
        fcmToken: 'secret-push-token',
        appVersion: '0.1.0',
        model: 'Pixel',
      });
      const data = await service.exportData(u.id, META);
      expect(data).toMatchObject({
        format: 'kestelim-personal-data/v1',
        account: { id: u.id, phone: '+905321234567', fullName: 'Ayşe' },
        kvkkConsent: { version: '1.0' },
        devices: [{ installationId: 'install-0001', platform: 'ANDROID', pushEnabled: true }],
      });
      expect(JSON.stringify(data)).not.toContain('secret-push-token');
      expect(auditRepo.entries.map((e) => e.action)).toContain('PERSONAL_DATA_EXPORTED');
    });
  });
});

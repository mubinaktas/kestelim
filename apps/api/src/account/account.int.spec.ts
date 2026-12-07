import request from 'supertest';
import { PrismaService } from '../prisma/prisma.service';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { RetentionService } from './retention.service';

describeDb('Citizen account + KVKK flow (real PostgreSQL, real AppModule)', () => {
  let db: TestDatabase;
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());

  async function login(phone: string, installationId = 'install-0001') {
    await http().post('/api/v1/auth/otp/request').send({ phone }).expect(202);
    const res = await http()
      .post('/api/v1/auth/otp/verify')
      .send({ phone, code: t.sms.lastCode(), device: { installationId, platform: 'ANDROID' } })
      .expect(200);
    return res.body as { accessToken: string; refreshToken: string; user: { id: string; isNewUser: boolean; kvkkConsentRequired: boolean } };
  }

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('profile → consent → settings → device → export → delete → anonymize → fresh account', async () => {
    const neighborhood = await db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] Test Mahallesi' } });
    const s1 = await login('0532 111 22 33');
    expect(s1.user).toMatchObject({ isNewUser: true, kvkkConsentRequired: true });
    const auth = { Authorization: `Bearer ${s1.accessToken}` };

    const me = await http().get('/api/v1/me').set(auth).expect(200);
    expect(me.body).toMatchObject({ phone: '+905321112233', kvkk: { consentRequired: true, currentVersion: '1.0' } });

    await http().post('/api/v1/me/kvkk-consent').set(auth).send({ version: '0.1' }).expect(409);
    const consented = await http().post('/api/v1/me/kvkk-consent').set(auth).send({ version: '1.0' }).expect(200);
    expect(consented.body).toMatchObject({ kvkk: { consentRequired: false } });

    const patched = await http()
      .patch('/api/v1/me')
      .set(auth)
      .send({ fullName: 'Ayşe Yılmaz', neighborhoodId: neighborhood.id })
      .expect(200);
    expect(patched.body).toMatchObject({ fullName: 'Ayşe Yılmaz', neighborhood: { id: neighborhood.id } });
    await http().patch('/api/v1/me').set(auth).send({ role: 'ADMIN' }).expect(400);

    const settings = {
      appointmentReminders: true,
      complaintUpdates: true,
      announcements: true,
      outages: false,
      events: false,
      marketDay: true,
      pharmacyMorning: false,
    };
    await http().put('/api/v1/me/notification-settings').set(auth).send(settings).expect(200, { ...settings, emergency: true });
    await http().put('/api/v1/me/notification-settings').set(auth).send({ announcements: true }).expect(400);

    await http()
      .post('/api/v1/devices')
      .set(auth)
      .send({ installationId: 'install-0001', platform: 'ANDROID', fcmToken: 'push-token-1' })
      .expect(200);

    const exported = await http().get('/api/v1/me/export').set(auth).expect(200);
    expect(exported.body).toMatchObject({ account: { fullName: 'Ayşe Yılmaz' }, devices: [{ pushEnabled: true }] });

    await http().delete('/api/v1/me').set(auth).expect(204);

    // Logged out everywhere: the access token no longer works, the refresh token is revoked.
    await http().get('/api/v1/me').set(auth).expect(401);
    await http().post('/api/v1/auth/refresh').send({ refreshToken: s1.refreshToken }).expect(401);
    expect(await db.prisma.device.count({ where: { userId: s1.user.id } })).toBe(0);

    // The number is free immediately: logging in again creates a brand-new account.
    const s2 = await login('0532 111 22 33', 'install-0002');
    expect(s2.user.isNewUser).toBe(true);
    expect(s2.user.id).not.toBe(s1.user.id);

    // 30 days later the deleted account is anonymized for good.
    await db.prisma.user.update({ where: { id: s1.user.id }, data: { deletedAt: new Date(Date.now() - 31 * 86400_000) } });
    const result = await t.app.get(RetentionService).run();
    expect(result.anonymized).toBe(1);
    const old = await db.prisma.user.findUniqueOrThrow({ where: { id: s1.user.id } });
    expect(old).toMatchObject({
      status: 'DELETED',
      phoneE164: null,
      deletedPhoneE164: null,
      fullName: null,
      neighborhoodId: null,
      kvkkVersion: null,
    });
    expect(old.anonymizedAt).toBeInstanceOf(Date);
    expect(await db.prisma.refreshToken.count({ where: { userId: s1.user.id } })).toBe(0);

    const actions = (await db.prisma.auditLog.findMany({ where: { entityId: s1.user.id } })).map((a) => a.action);
    expect(actions).toEqual(
      expect.arrayContaining(['KVKK_CONSENT_GIVEN', 'PERSONAL_DATA_EXPORTED', 'ACCOUNT_DELETED', 'ACCOUNT_ANONYMIZED']),
    );
  });

  it('a push token follows the last account that registered it', async () => {
    const a = await login('0532 222 33 44', 'install-a-0001');
    const b = await login('0532 333 44 55', 'install-b-0001');
    const dev = { platform: 'IOS', fcmToken: 'shared-token' };
    await http().post('/api/v1/devices').set('Authorization', `Bearer ${a.accessToken}`).send({ installationId: 'install-a-0001', ...dev }).expect(200);
    await http().post('/api/v1/devices').set('Authorization', `Bearer ${b.accessToken}`).send({ installationId: 'install-b-0001', ...dev }).expect(200);
    const holders = await db.prisma.device.findMany({ where: { fcmToken: 'shared-token' } });
    expect(holders.map((d) => d.userId)).toEqual([b.user.id]);
  });

  it('every /me endpoint requires a citizen token', async () => {
    for (const [method, path] of [
      ['get', '/api/v1/me'],
      ['patch', '/api/v1/me'],
      ['delete', '/api/v1/me'],
      ['get', '/api/v1/me/export'],
      ['post', '/api/v1/me/kvkk-consent'],
      ['get', '/api/v1/me/notification-settings'],
      ['put', '/api/v1/me/notification-settings'],
      ['post', '/api/v1/devices'],
    ] as const) {
      await http()[method](path).expect(401);
    }
  });

  it('the advisory job lock lets only one runner in', async () => {
    const { PgAdvisoryJobLock } = await import('../common/job-lock');
    const lock = new PgAdvisoryJobLock(db.prisma as unknown as PrismaService);
    let release!: () => void;
    const first = lock.runExclusive('test-job', () => new Promise<void>((r) => (release = r)));
    await new Promise((r) => setTimeout(r, 200));
    await expect(lock.runExclusive('test-job', () => Promise.resolve())).resolves.toBe(false);
    release();
    await expect(first).resolves.toBe(true);
  });
});

import request from 'supertest';
import { PrismaService } from '../prisma/prisma.service';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { sha256Hex } from '../common/crypto';
import { AccountRepository } from './account.repository';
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

  it('deleting the account frees upcoming appointment seats and library desks; export lists them; anonymization drops notes', async () => {
    const s = await login('0532 444 55 66', 'install-del-0001');
    const auth = { Authorization: `Bearer ${s.accessToken}` };
    const unit = await db.prisma.unit.create({ data: { name: '[ÖRNEK] Silme Birimi' } });
    const service = await db.prisma.service.create({ data: { unitId: unit.id, name: '[ÖRNEK] Silme Hizmeti', durationMinutes: 20 } });
    const startsAt = new Date(Date.now() + 3 * 86400_000);
    const slot = await db.prisma.appointmentSlot.create({
      data: { serviceId: service.id, startsAt, endsAt: new Date(startsAt.getTime() + 20 * 60_000), capacity: 1 },
    });
    await http()
      .post('/api/v1/appointments')
      .set(auth)
      .set('Idempotency-Key', 'delete-test-key-0001')
      .send({ slotId: slot.id, note: 'Telefonum 0532 444 55 66' })
      .expect(201);
    const desk = await db.prisma.libraryResource.create({ data: { unitId: unit.id, type: 'DESK', name: 'Masa 1' } });
    const reservation = await db.prisma.libraryReservation.create({
      data: { resourceId: desk.id, unitId: unit.id, userId: s.user.id, startsAt, endsAt: new Date(startsAt.getTime() + 3600_000), code: 'ACD347' },
    });

    const exported = await http().get('/api/v1/me/export').set(auth).expect(200);
    expect(exported.body).toMatchObject({
      appointments: [{ service: '[ÖRNEK] Silme Hizmeti', status: 'BOOKED', note: 'Telefonum 0532 444 55 66' }],
      libraryReservations: [{ id: reservation.id, resource: 'Masa 1' }],
    });

    await http().delete('/api/v1/me').set(auth).expect(204);
    expect((await db.prisma.appointmentSlot.findUniqueOrThrow({ where: { id: slot.id } })).bookedCount).toBe(0);
    const appt = await db.prisma.appointment.findFirstOrThrow({ where: { userId: s.user.id } });
    expect(appt).toMatchObject({ status: 'CANCELLED_BY_USER', cancelReason: 'ACCOUNT_DELETED' });
    expect((await db.prisma.libraryReservation.findUniqueOrThrow({ where: { id: reservation.id } })).status).toBe('CANCELLED');

    await db.prisma.user.update({ where: { id: s.user.id }, data: { deletedAt: new Date(Date.now() - 31 * 86400_000) } });
    await t.app.get(RetentionService).run();
    expect((await db.prisma.appointment.findFirstOrThrow({ where: { userId: s.user.id } })).note).toBeNull();
  });

  it('logout-all ends every citizen session of the caller, and only theirs', async () => {
    const phone = '0532 555 66 77';
    const a1 = await login(phone, 'install-all-0001');
    const a2 = await login(phone, 'install-all-0002');
    const other = await login('0532 555 66 78', 'install-all-0003');

    await http().post('/api/v1/auth/logout-all').expect(401);
    await http().post('/api/v1/auth/logout-all').set('Authorization', `Bearer ${a1.accessToken}`).expect(204);

    await http().post('/api/v1/auth/refresh').send({ refreshToken: a1.refreshToken }).expect(401);
    await http().post('/api/v1/auth/refresh').send({ refreshToken: a2.refreshToken }).expect(401);
    await http().post('/api/v1/auth/refresh').send({ refreshToken: other.refreshToken }).expect(200);
    // Logging in again works normally.
    await login(phone, 'install-all-0001');
  });

  it('complaints: export includes them; deletion keeps the municipal record but anonymization unlinks the person (K-049)', async () => {
    const s = await login('0532 777 88 99', 'install-cmp-0001');
    const other = await login('0532 777 88 00', 'install-cmp-0002');
    const auth = { Authorization: `Bearer ${s.accessToken}` };
    const otherAuth = { Authorization: `Bearer ${other.accessToken}` };
    const unit = await db.prisma.unit.create({ data: { name: '[ÖRNEK] Şikayet Birimi' } });
    const category = await db.prisma.complaintCategory.create({
      data: { slug: 'kvkk-ornek', name: '[ÖRNEK] Yol', defaultUnitId: unit.id },
    });
    const body = {
      categoryId: category.id,
      title: '[ÖRNEK] Kaldırım kırık',
      description: '[ÖRNEK] Evimin önündeki kaldırım kırık.',
      addressText: '[ÖRNEK] Örnek Sk. No:1',
      lat: 40.2,
      lng: 29.21,
    };
    const mine = await http().post('/api/v1/complaints').set(auth).set('Idempotency-Key', 'kvkk-complaint-0001').send(body).expect(201);
    const { id, trackingNo } = (mine.body as { complaint: { id: string; trackingNo: string } }).complaint;
    await http().post(`/api/v1/complaints/${id}/comments`).set(auth).send({ text: '[ÖRNEK] Akşam 18:00 sonrası evdeyim' }).expect(200);
    const theirs = await http()
      .post('/api/v1/complaints')
      .set(otherAuth)
      .set('Idempotency-Key', 'kvkk-complaint-0002')
      .send({ ...body, lat: 40.2001 })
      .expect(201);
    const theirsId = (theirs.body as { complaint: { id: string; trackingNo: string } }).complaint.id;
    await http().post(`/api/v1/complaints/${theirsId}/support`).set(auth).expect(200);
    await db.prisma.complaint.update({ where: { id }, data: { status: 'RESOLVED', resolvedAt: new Date() } });
    await http().post(`/api/v1/complaints/${id}/rate`).set(auth).send({ score: 4, note: '[ÖRNEK] Teşekkürler Ayşe Hanım' }).expect(200);

    const exported = await http().get('/api/v1/me/export').set(auth).expect(200);
    expect(exported.body).toMatchObject({
      complaints: [
        {
          trackingNo,
          category: '[ÖRNEK] Yol',
          title: '[ÖRNEK] Kaldırım kırık',
          status: 'CLOSED',
          satisfactionScore: 4,
          satisfactionNote: '[ÖRNEK] Teşekkürler Ayşe Hanım',
          myComments: [{ text: '[ÖRNEK] Akşam 18:00 sonrası evdeyim' }],
          photoCount: 0,
        },
      ],
      complaintSupports: [{ trackingNo: (theirs.body as { complaint: { trackingNo: string } }).complaint.trackingNo }],
    });

    // Deleting does not touch the municipal record yet; the person can no longer reach it.
    await http().delete('/api/v1/me').set(auth).expect(204);
    expect((await db.prisma.complaint.findUniqueOrThrow({ where: { id } })).userId).toBe(s.user.id);

    await db.prisma.user.update({ where: { id: s.user.id }, data: { deletedAt: new Date(Date.now() - 31 * 86400_000) } });
    await t.app.get(RetentionService).run();

    const kept = await db.prisma.complaint.findUniqueOrThrow({ where: { id } });
    expect(kept).toMatchObject({
      userId: null,
      trackingNo,
      status: 'CLOSED',
      satisfactionScore: 4,
      satisfactionNote: null,
      idempotencyKey: null,
      categoryId: category.id,
    });
    const events = await db.prisma.complaintEvent.findMany({ where: { complaintId: id } });
    expect(events.some((e) => e.actorId === s.user.id)).toBe(false);
    expect(JSON.stringify(events.map((e) => e.payload))).not.toMatch(/18:00|Ayşe/);
    expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['CREATED', 'COMMENT', 'RATED']));
    expect(await db.prisma.complaintSupport.count({ where: { userId: s.user.id } })).toBe(0);
    // The supported complaint keeps its count: the signal is statistics, not personal data.
    expect((await db.prisma.complaint.findUniqueOrThrow({ where: { id: theirsId } })).supportCount).toBe(1);
    // Other people's records are untouched.
    expect((await db.prisma.complaint.findUniqueOrThrow({ where: { id: theirsId } })).userId).toBe(other.user.id);
  });

  it('retention deletes refresh-token rows 30 days after expiry, not earlier; an old rotated token still trips theft detection (K-110)', async () => {
    const me = await login('0532 555 66 90', 'install-ret-0001');
    const userId = me.user.id;
    const DAY = 86_400_000;
    const row = (raw: string, familyId: string, expiresInDays: number, revoked: boolean) =>
      db.prisma.refreshToken.create({
        data: {
          userId,
          familyId,
          tokenHash: sha256Hex(raw),
          expiresAt: new Date(Date.now() + expiresInDays * DAY),
          revokedAt: revoked ? new Date(Date.now() - 40 * DAY) : null,
        },
      });
    // Family F: a long-expired rotated token, a recently expired rotated token, and the person's live session.
    const family = (await db.prisma.refreshToken.findUniqueOrThrow({ where: { tokenHash: sha256Hex(me.refreshToken) } })).familyId;
    const ancient = await row('raw-ancient-token-0000000000000001', family, -31, true);
    const recent = await row('raw-recent-token-00000000000000002', family, -29, true);
    const otherFamily = await row('raw-other-family-token-000000003', '00000000-0000-7000-8000-00000000a110', -45, false);

    const result = await t.app.get(RetentionService).run();
    expect(result.refreshTokensPurged).toBeGreaterThanOrEqual(2);
    const left = new Set((await db.prisma.refreshToken.findMany({ where: { userId }, select: { id: true } })).map((r) => r.id));
    expect(left.has(ancient.id)).toBe(false);
    expect(left.has(otherFamily.id)).toBe(false);
    expect(left.has(recent.id)).toBe(true);

    // The live session is untouched…
    const rotated = (await http().post('/api/v1/auth/refresh').send({ refreshToken: me.refreshToken }).expect(200)).body as { refreshToken: string };
    // …and replaying the recently expired, already rotated token still revokes the whole family (theft detection).
    await http().post('/api/v1/auth/refresh').send({ refreshToken: 'raw-recent-token-00000000000000002' }).expect(401);
    await http().post('/api/v1/auth/refresh').send({ refreshToken: rotated.refreshToken }).expect(401);
    // A purged token is simply unknown.
    await http().post('/api/v1/auth/refresh').send({ refreshToken: 'raw-ancient-token-0000000000000001' }).expect(401);
  });

  it('the refresh-token purge works in batches until the backlog is gone (K-110)', async () => {
    const u = await db.prisma.user.create({ data: { phoneE164: '+905325556691' } });
    const old = new Date(Date.now() - 60 * 86_400_000);
    await db.prisma.refreshToken.createMany({
      data: Array.from({ length: 7 }, (_, i) => ({ userId: u.id, familyId: '00000000-0000-7000-8000-00000000b110', tokenHash: `batch-${i}`, expiresAt: old })),
    });
    const cutoff = new Date(Date.now() - 30 * 86_400_000);
    expect(await t.app.get(AccountRepository).purgeExpiredRefreshTokens(cutoff, 3)).toBe(7);
    expect(await db.prisma.refreshToken.count({ where: { userId: u.id } })).toBe(0);
    expect(await t.app.get(AccountRepository).purgeExpiredRefreshTokens(cutoff, 3)).toBe(0);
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

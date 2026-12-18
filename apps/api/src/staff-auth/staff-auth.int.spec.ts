import request from 'supertest';
import { PrismaService } from '../prisma/prisma.service';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { PrismaStaffCredentialRepository } from './prisma/prisma-staff-credential.repository';
import { StaffAuthService } from './staff-auth.service';
import { timeStep, totpAt } from './totp';

const PASSWORD = 'Masa-Lamba-Kalem-42';

describeDb('Panel login on real PostgreSQL (password + TOTP, staff tokens, unit scope)', () => {
  let db: TestDatabase;
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('first login → TOTP setup → session; then password + code; staff token is /admin only', async () => {
    const unit = await db.prisma.unit.create({ data: { name: '[ÖRNEK] Zabıta Müdürlüğü' } });
    await t.app.get(StaffAuthService).createStaff({
      email: 'zabita@example.org',
      fullName: 'Deneme Personel',
      role: 'STAFF',
      password: PASSWORD,
      unitIds: [unit.id],
    });

    const login = await http().post('/api/v1/admin/auth/login').send({ email: 'zabita@example.org', password: PASSWORD }).expect(200);
    expect(login.body).toMatchObject({ next: 'TOTP_SETUP' });
    const challengeToken = (login.body as { challengeToken: string }).challengeToken;

    const setup = await http().post('/api/v1/admin/auth/totp/setup').send({ challengeToken }).expect(200);
    const secret = (setup.body as { secret: string }).secret;
    const activated = await http()
      .post('/api/v1/admin/auth/totp/activate')
      .send({ challengeToken, code: totpAt(secret, timeStep(new Date())) })
      .expect(200);
    const session = activated.body as { accessToken: string; refreshToken: string; recoveryCodes: string[] };
    expect(session.recoveryCodes).toHaveLength(10);

    const me = await http().get('/api/v1/admin/auth/me').set('Authorization', `Bearer ${session.accessToken}`).expect(200);
    expect(me.body).toMatchObject({ email: 'zabita@example.org', role: 'STAFF', unitIds: [unit.id], totpEnabled: true, recoveryCodesLeft: 10 });

    // Staff token does not open citizen endpoints, and a staff refresh token does not rotate on /auth.
    await http().get('/api/v1/me').set('Authorization', `Bearer ${session.accessToken}`).expect(401);
    await http().post('/api/v1/auth/refresh').send({ refreshToken: session.refreshToken }).expect(401);
    const rotated = await http().post('/api/v1/admin/auth/refresh').send({ refreshToken: session.refreshToken }).expect(200);
    expect(rotated.body).toHaveProperty('accessToken');

    // Second login with a recovery code (the TOTP step of activation is used up for this 30 s window).
    const again = await http().post('/api/v1/admin/auth/login').send({ email: 'ZABITA@example.org', password: PASSWORD }).expect(200);
    expect(again.body).toMatchObject({ next: 'TOTP_VERIFY' });
    const used = await http()
      .post('/api/v1/admin/auth/totp/verify')
      .send({ challengeToken: (again.body as { challengeToken: string }).challengeToken, recoveryCode: session.recoveryCodes[0] })
      .expect(200);
    expect(used.body).toMatchObject({ recoveryCodesLeft: 9 });

    const credential = await db.prisma.staffCredential.findUniqueOrThrow({ where: { email: 'zabita@example.org' } });
    expect(credential.passwordHash).toMatch(/^\$argon2id\$/);
    expect(credential.totpSecretEnc).not.toContain(secret);
    const actions = (await db.prisma.auditLog.findMany({ where: { entityId: credential.id } })).map((a) => a.action);
    expect(actions).toEqual(expect.arrayContaining(['STAFF_TOTP_ENABLED', 'STAFF_LOGIN_SUCCEEDED', 'STAFF_RECOVERY_CODE_USED']));
  });

  it('concurrent wrong passwords cannot slip past the 5-attempt lock (atomic SQL counter)', async () => {
    await t.app.get(StaffAuthService).createStaff({ email: 'kilit@example.org', fullName: 'Kilit Deneme', role: 'STAFF', password: PASSWORD });
    const repo = new PrismaStaffCredentialRepository(db.prisma as unknown as PrismaService);
    const cred = await repo.findByEmail('kilit@example.org');
    const now = new Date();
    const results = await Promise.all(Array.from({ length: 12 }, () => repo.registerFailure(cred!.id, now, 5, 15 * 60_000)));
    expect(results.filter((r) => r.locked).length).toBeGreaterThan(0);
    const after = await repo.findByEmail('kilit@example.org');
    expect(after!.lockedUntil!.getTime()).toBeGreaterThan(now.getTime());

    const res = await http().post('/api/v1/admin/auth/login').send({ email: 'kilit@example.org', password: PASSWORD }).expect(423);
    expect(res.body).toMatchObject({ code: 'STAFF_ACCOUNT_LOCKED' });
  });

  it('a TOTP step is accepted once even under concurrent use (replay race)', async () => {
    const { userId } = await t.app
      .get(StaffAuthService)
      .createStaff({ email: 'yaris@example.org', fullName: 'Yarış Deneme', role: 'STAFF', password: PASSWORD });
    const repo = new PrismaStaffCredentialRepository(db.prisma as unknown as PrismaService);
    const cred = await repo.findByUserId(userId);
    await db.prisma.staffCredential.update({ where: { id: cred!.id }, data: { totpSecretEnc: 'x', totpEnabledAt: new Date() } });
    const step = timeStep(new Date());
    const wins = await Promise.all(Array.from({ length: 10 }, () => repo.advanceTotpStep(cred!.id, step)));
    expect(wins.filter(Boolean)).toHaveLength(1);
  });
  it('admin password reset: old access token dies at once; the temporary password only opens /me and /password (K-170)', async () => {
    const svc = t.app.get(StaffAuthService);
    const enroll = async (email: string, password: string) => {
      const login = await http().post('/api/v1/admin/auth/login').send({ email, password }).expect(200);
      const challengeToken = (login.body as { challengeToken: string }).challengeToken;
      const setup = await http().post('/api/v1/admin/auth/totp/setup').send({ challengeToken }).expect(200);
      const secret = (setup.body as { secret: string }).secret;
      const res = await http().post('/api/v1/admin/auth/totp/activate').send({ challengeToken, code: totpAt(secret, timeStep(new Date())) }).expect(200);
      return { token: (res.body as { accessToken: string }).accessToken, secret };
    };
    await svc.createStaff({ email: 'yonetici@example.org', fullName: 'Yönetici Deneme', role: 'ADMIN', password: PASSWORD });
    const { userId } = await svc.createStaff({ email: 'sifirla@example.org', fullName: 'Sıfırlanan Personel', role: 'STAFF', password: PASSWORD });
    const admin = await enroll('yonetici@example.org', PASSWORD);
    const victim = await enroll('sifirla@example.org', PASSWORD);
    const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
    await http().get('/api/v1/admin/auth/me').set(auth(victim.token)).expect(200);

    // iat has 1 s resolution; make sure the reset lands in a later second than the token.
    await new Promise((r) => setTimeout(r, 1100));
    const reset = await http().post(`/api/v1/admin/staff/${userId}/reset-password`).set(auth(admin.token)).expect(200);
    const temporary = (reset.body as { temporaryPassword: string }).temporaryPassword;
    expect(typeof temporary).toBe('string');
    const dead = await http().get('/api/v1/admin/auth/me').set(auth(victim.token)).expect(401);
    expect(dead.body).toMatchObject({ code: 'UNAUTHENTICATED' });

    // Log in with the temporary password: only "who am I" and "change password" answer.
    await new Promise((r) => setTimeout(r, 1000));
    const login = await http().post('/api/v1/admin/auth/login').send({ email: 'sifirla@example.org', password: temporary }).expect(200);
    const verify = await http()
      .post('/api/v1/admin/auth/totp/verify')
      // The 2FA secret survives a password reset. Activation used this or the previous 30 s step, so the next step
      // (inside the ±1 window) is always fresh.
      .send({ challengeToken: (login.body as { challengeToken: string }).challengeToken, code: totpAt(victim.secret, timeStep(new Date()) + 1) })
      .expect(200);
    const temp = (verify.body as { accessToken: string }).accessToken;
    await http().get('/api/v1/admin/auth/me').set(auth(temp)).expect(200).expect((r) => expect(r.body).toMatchObject({ mustChangePassword: true }));
    const blocked = await http().get('/api/v1/admin/staff').set(auth(temp)).expect(403);
    expect(blocked.body).toMatchObject({ code: 'PASSWORD_CHANGE_REQUIRED' });
    await http().post('/api/v1/admin/auth/password').set(auth(temp)).send({ currentPassword: temporary, newPassword: 'Yepyeni-Uzun-Parola-77' }).expect(204);
  });
});

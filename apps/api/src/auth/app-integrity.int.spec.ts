import request from 'supertest';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';

jest.setTimeout(30_000);

// The app module is loaded once per spec file, so the mode is fixed per file (monitor here, enforce in
// app-integrity-enforce.int.spec.ts).
describeDb('OTP request with an app integrity token, monitor mode (K-122)', () => {
  let db: TestDatabase;
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());
  const token = 'attestation-'.repeat(20);

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url, { APP_INTEGRITY_MODE: 'monitor' });
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('accepts the token and requests without one; nothing is blocked in monitor mode', async () => {
    await http().post('/api/v1/auth/otp/request').send({ phone: '0532 111 00 01', integrityToken: token, integrityPlatform: 'ANDROID' }).expect(202);
    await http().post('/api/v1/auth/otp/request').send({ phone: '0532 111 00 02', integrityToken: token, integrityPlatform: 'IOS' }).expect(202);
    await http().post('/api/v1/auth/otp/request').send({ phone: '0532 111 00 03' }).expect(202);
    expect(t.sms.sent.length).toBe(3);
  });

  it('validates the new fields', async () => {
    await http().post('/api/v1/auth/otp/request').send({ phone: '0532 111 00 04', integrityToken: token, integrityPlatform: 'WINDOWS' }).expect(400);
    await http().post('/api/v1/auth/otp/request').send({ phone: '0532 111 00 04', integrityToken: 'x'.repeat(16385), integrityPlatform: 'IOS' }).expect(400);
    await http().post('/api/v1/auth/otp/request').send({ phone: '0532 111 00 04', integrityToken: 5 }).expect(400);
  });
});

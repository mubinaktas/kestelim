import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from './app.setup';
import { OtpRepository, RefreshTokenRepository, UserRepository } from './auth/auth.repositories';
import {
  FakeClock,
  InMemoryOtpRepository,
  InMemoryRefreshTokenRepository,
  InMemoryUserRepository,
  RecordingSmsProvider,
} from './auth/testing/in-memory-repositories';
import { Clock } from './common/clock';
import { PrismaService } from './prisma/prisma.service';
import { SmsProvider } from './sms/sms-provider';

/**
 * HTTP-level test of the real AppModule (routing, validation, error format, auth flow) with
 * persistence swapped for in-memory repositories. DB-backed integration tests (Testcontainers)
 * arrive with Faz 1 — see docs/KARARLAR.md K-016.
 */
describe('KESTELİM API (e2e, in-memory persistence)', () => {
  let app: INestApplication<App>;
  const sms = new RecordingSmsProvider();
  const device = { installationId: 'install-0001', platform: 'ANDROID', appVersion: '0.1.0' };

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_ACCESS_SECRET: 'e2e-jwt-secret-e2e-jwt-secret-e2e-0001',
      OTP_PEPPER: 'e2e-pepper-e2e-pepper-e2e-pepper-0001',
      TOTP_ENCRYPTION_KEY: 'test-totp-key-test-totp-key-test-totp-0001',
      SMS_PROVIDER: 'console',
    });
    // AppModule validates the environment when it is first imported, so import it after setting env.
    const { AppModule } = await import('./app.module');
    const clock = new FakeClock();

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ $queryRaw: () => Promise.resolve([{ ok: 1 }]), $disconnect: () => Promise.resolve() })
      .overrideProvider(Clock)
      .useValue(clock)
      .overrideProvider(OtpRepository)
      .useValue(new InMemoryOtpRepository(clock))
      .overrideProvider(RefreshTokenRepository)
      .useValue(new InMemoryRefreshTokenRepository(clock))
      .overrideProvider(UserRepository)
      .useValue(new InMemoryUserRepository())
      .overrideProvider(SmsProvider)
      .useValue(sms)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health answers outside the /api/v1 prefix with a request id', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok' });
    expect(res.headers['x-request-id']).toBeDefined();
  });

  it('GET /health/ready reports the database state', async () => {
    const res = await request(app.getHttpServer()).get('/health/ready').expect(200);
    expect(res.body).toEqual({ status: 'ok', db: 'up', checks: { db: 'up', redis: 'off', scheduler: 'off' }, version: 'unknown' });
  });

  it('returns the standard error shape with a Turkish message', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .set('x-request-id', 'test-request-0001')
      .send({ phone: '0224 123 45 67' })
      .expect(400);
    expect(res.body).toEqual({
      code: 'PHONE_INVALID',
      message: expect.stringContaining('cep telefonu') as unknown,
      requestId: 'test-request-0001',
    });
  });

  it('rejects unknown body fields (whitelist validation)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/otp/request')
      .send({ phone: '05321234567', isAdmin: true })
      .expect(400);
    expect((res.body as { code: string }).code).toBe('VALIDATION_FAILED');
  });

  it('runs the full OTP → tokens → refresh → reuse detection → logout flow', async () => {
    const http = request(app.getHttpServer());

    const req = await http.post('/api/v1/auth/otp/request').send({ phone: '0532 765 43 21' }).expect(202);
    expect(req.body).toEqual({ phone: '+905327654321', expiresInSeconds: 300 });

    const login = await http
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '05327654321', code: sms.lastCode(), device })
      .expect(200);
    const loginBody = login.body as {
      accessToken: string;
      refreshToken: string;
      user: { isNewUser: boolean; kvkkConsentRequired: boolean };
    };
    expect(loginBody.accessToken.split('.')).toHaveLength(3);
    expect(loginBody.user).toMatchObject({ isNewUser: true, kvkkConsentRequired: true });

    const refreshed = await http.post('/api/v1/auth/refresh').send({ refreshToken: loginBody.refreshToken }).expect(200);
    const newRefresh = (refreshed.body as { refreshToken: string }).refreshToken;
    expect(newRefresh).not.toBe(loginBody.refreshToken);

    const reused = await http.post('/api/v1/auth/refresh').send({ refreshToken: loginBody.refreshToken }).expect(401);
    expect((reused.body as { code: string }).code).toBe('REFRESH_REUSED');

    // the family is revoked, so the newest token is dead as well
    await http.post('/api/v1/auth/refresh').send({ refreshToken: newRefresh }).expect(401);
    await http.post('/api/v1/auth/logout').send({ refreshToken: newRefresh }).expect(204);
  });

  it('recognises a returning user', async () => {
    const http = request(app.getHttpServer());
    await http.post('/api/v1/auth/otp/request').send({ phone: '05327654321' }).expect(202);
    const login = await http
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '05327654321', code: sms.lastCode(), device })
      .expect(200);
    expect((login.body as { user: { isNewUser: boolean } }).user.isNewUser).toBe(false);
  });

  it('rejects a wrong code with attemptsLeft', async () => {
    const http = request(app.getHttpServer());
    await http.post('/api/v1/auth/otp/request').send({ phone: '05551112233' }).expect(202);
    const code = sms.lastCode();
    const wrong = code === '000000' ? '111111' : '000000';
    const res = await http.post('/api/v1/auth/otp/verify').send({ phone: '05551112233', code: wrong, device }).expect(400);
    expect(res.body).toMatchObject({ code: 'OTP_INVALID', details: { attemptsLeft: 4 } });
  });
});

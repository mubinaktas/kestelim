import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../app.setup';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfigRepository } from './app-config.repositories';
import { InMemoryAppConfigRepository } from './testing/in-memory-app-config.repository';

describe('GET /api/v1/app-config (e2e, in-memory persistence)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      JWT_ACCESS_SECRET: 'e2e-jwt-secret-e2e-jwt-secret-e2e-0004',
      OTP_PEPPER: 'e2e-pepper-e2e-pepper-e2e-pepper-0004',
      TOTP_ENCRYPTION_KEY: 'test-totp-key-test-totp-key-test-totp-0004',
      SMS_PROVIDER: 'console',
    });
    const { AppModule } = await import('../app.module');
    const repo = new InMemoryAppConfigRepository();
    repo.config = [{ key: 'min_version_ios', value: '0.2.0' }];
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ $queryRaw: () => Promise.resolve([{ ok: 1 }]), $disconnect: () => Promise.resolve() })
      .overrideProvider(AppConfigRepository)
      .useValue(repo)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('works without login and is briefly cacheable', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/app-config').expect(200);
    expect(res.headers['cache-control']).toBe('public, max-age=60');
    expect(res.body).toMatchObject({ maintenance: { enabled: false }, client: null });
  });

  it('evaluates the calling client version', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/app-config?platform=IOS&version=0.1.5').expect(200);
    expect(res.body).toMatchObject({ client: { platform: 'IOS', updateRequired: true } });
  });

  it.each(['?platform=IOS', '?version=0.1.0', '?platform=WEB&version=0.1.0', '?platform=IOS&version=1.0'])(
    'rejects an incomplete or invalid client description (%s)',
    async (qs) => {
      const res = await request(app.getHttpServer()).get(`/api/v1/app-config${qs}`).expect(400);
      expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    },
  );
});

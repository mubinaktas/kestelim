import { Controller, Get, INestApplication, Ip, Module } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { validateEnv } from './env';

@Controller()
class IpController {
  @Get('ip')
  ip(@Ip() ip: string) {
    return { ip };
  }
}

@Module({ controllers: [IpController] })
class IpModule {}

const BASE = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_ACCESS_SECRET: 'x'.repeat(32),
  OTP_PEPPER: 'y'.repeat(32),
  TOTP_ENCRYPTION_KEY: 'z'.repeat(32),
};

async function appWith(trust: unknown): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({ imports: [IpModule] }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  if (trust !== false) app.set('trust proxy', trust);
  await app.init();
  return app;
}

/**
 * K-103: the panel calls the API from its server and forwards the browser's X-Forwarded-For.
 * Citizen → load balancer → panel → (LB) → API must still give rate limits and the audit log
 * the real client IP, and a client must not be able to spoof it.
 */
describe('TRUST_PROXY', () => {
  it('parses false / true / hop count / ranges, and refuses junk', () => {
    expect(validateEnv(BASE).TRUST_PROXY).toBe(false);
    expect(validateEnv({ ...BASE, TRUST_PROXY: 'false' }).TRUST_PROXY).toBe(false);
    expect(validateEnv({ ...BASE, TRUST_PROXY: 'true' }).TRUST_PROXY).toBe(1);
    expect(validateEnv({ ...BASE, TRUST_PROXY: '2' }).TRUST_PROXY).toBe(2);
    expect(validateEnv({ ...BASE, TRUST_PROXY: 'loopback, uniquelocal, 10.0.0.0/8, fd00::/8, 192.0.2.10' }).TRUST_PROXY).toEqual([
      'loopback',
      'uniquelocal',
      '10.0.0.0/8',
      'fd00::/8',
      '192.0.2.10',
    ]);
    for (const bad of ['10.0.0.0/33', 'everyone', '10.0.0/8', '1.2.3.4/8/1']) {
      expect(() => validateEnv({ ...BASE, TRUST_PROXY: bad })).toThrow(/TRUST_PROXY/);
    }
  });

  it('with internal ranges trusted, the client IP survives LB → panel → LB → API and cannot be spoofed', async () => {
    const app = await appWith(validateEnv({ ...BASE, TRUST_PROXY: 'loopback,uniquelocal' }).TRUST_PROXY);
    try {
      // Client sent a fake XFF; the public LB appended the real address; panel and inner LB appended theirs.
      const res = await request(app.getHttpServer()).get('/ip').set('X-Forwarded-For', '6.6.6.6, 203.0.113.7, 10.0.1.5, 10.0.2.9');
      expect(res.body).toEqual({ ip: '203.0.113.7' });
    } finally {
      await app.close();
    }
  });

  it('a single trusted hop would see the panel server instead (why "true" is not enough there)', async () => {
    const app = await appWith(1);
    try {
      const res = await request(app.getHttpServer()).get('/ip').set('X-Forwarded-For', '203.0.113.7, 10.0.1.5');
      expect(res.body).toEqual({ ip: '10.0.1.5' });
    } finally {
      await app.close();
    }
  });

  it('without trust, X-Forwarded-For is ignored', async () => {
    const app = await appWith(false);
    try {
      const res = await request(app.getHttpServer()).get('/ip').set('X-Forwarded-For', '203.0.113.7');
      expect((res.body as { ip: string }).ip).not.toBe('203.0.113.7');
    } finally {
      await app.close();
    }
  });
});

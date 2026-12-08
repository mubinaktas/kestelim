import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { App } from 'supertest/types';
import { configureApp } from '../app.setup';
import { RecordingSmsProvider } from '../auth/testing/in-memory-repositories';
import { SmsProvider } from '../sms/sms-provider';

export interface TestApp {
  app: INestApplication<App>;
  sms: RecordingSmsProvider;
}

/**
 * The real AppModule against a real (throwaway) database: everything except SMS is production
 * code. Env must be set before AppModule is imported, hence the dynamic import.
 */
export async function createDbTestApp(
  databaseUrl: string,
  env: Record<string, string> = {},
  overrides: [unknown, unknown][] = [],
): Promise<TestApp> {
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: databaseUrl,
    JWT_ACCESS_SECRET: 'int-jwt-secret-int-jwt-secret-int-jwt-0001',
    OTP_PEPPER: 'int-pepper-int-pepper-int-pepper-int-0001',
    TOTP_ENCRYPTION_KEY: 'test-totp-key-test-totp-key-test-totp-0001',
    SMS_PROVIDER: 'console',
    JOBS_ENABLED: 'false',
    ...env,
  });
  const { AppModule } = await import('../app.module');
  const sms = new RecordingSmsProvider();
  let builder = Test.createTestingModule({ imports: [AppModule] }).overrideProvider(SmsProvider).useValue(sms);
  for (const [token, value] of overrides) builder = builder.overrideProvider(token).useValue(value);
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();
  return { app, sms };
}

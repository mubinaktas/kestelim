import { INestApplication } from '@nestjs/common';
import { Test, TestingModuleBuilder } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../../app.setup';
import { RefreshTokenRepository, UserRepository } from '../../auth/auth.repositories';
import type { StaffRole } from '../../auth/auth.types';
import {
  FakeClock,
  InMemoryRefreshTokenRepository,
  InMemoryUserRepository,
} from '../../auth/testing/in-memory-repositories';
import { AuditLogRepository } from '../../audit/audit.repository';
import { InMemoryAuditLogRepository } from '../../audit/testing/in-memory-audit-log.repository';
import { Clock } from '../../common/clock';
import { PrismaService } from '../../prisma/prisma.service';
import { PasswordHasher } from '../security/password-hasher';
import { base32Decode, hotp, timeStep } from '../security/totp';
import { StaffAuthService } from '../staff-auth.service';
import { StaffCredentialRepository } from '../staff-credential.repository';
import { InMemoryStaffCredentialRepository } from './in-memory-staff-credential.repository';

export const TEST_STAFF_PASSWORD = 'kestel dağları sabah sisli';

/**
 * The whole AppModule over HTTP with in-memory persistence and a fake clock, plus helpers to sign
 * staff members in the way the panel would.
 */
export async function createStaffTestApp(
  clock: FakeClock,
  customize: (builder: TestingModuleBuilder, shared: { audit: InMemoryAuditLogRepository }) => TestingModuleBuilder = (
    b,
  ) => b,
) {
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
    JWT_ACCESS_SECRET: 'e2e-jwt-secret-e2e-jwt-secret-e2e-0003',
    OTP_PEPPER: 'e2e-pepper-e2e-pepper-e2e-pepper-0003',
    SMS_PROVIDER: 'console',
    TOTP_ENCRYPTION_KEY: Buffer.alloc(32, 3).toString('base64'),
  });
  const { AppModule } = await import('../../app.module');
  const users = new InMemoryUserRepository();
  const credentials = new InMemoryStaffCredentialRepository(users);
  const audit = new InMemoryAuditLogRepository();

  const builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue({ $queryRaw: () => Promise.resolve([{ ok: 1 }]), $disconnect: () => Promise.resolve() })
    .overrideProvider(Clock)
    .useValue(clock)
    .overrideProvider(UserRepository)
    .useValue(users)
    .overrideProvider(RefreshTokenRepository)
    .useValue(new InMemoryRefreshTokenRepository(clock))
    .overrideProvider(StaffCredentialRepository)
    .useValue(credentials)
    .overrideProvider(AuditLogRepository)
    .useValue(audit)
    .overrideProvider(PasswordHasher)
    .useValue(new PasswordHasher({ N: 2 ** 10, r: 8, p: 1 }));
  const moduleRef = await customize(builder, { audit }).compile();

  const app: INestApplication<App> = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  const http = () => request(app.getHttpServer());

  /** Invites and enrols through the HTTP API; returns the session and the authenticator seed. */
  async function enrolStaff(email: string, role: StaffRole) {
    const invitation = await app
      .get(StaffAuthService)
      .invite({ email, fullName: `[ÖRNEK] ${role}`, role }, { actorId: null });
    const start = await http().post('/api/v1/admin/auth/enroll').send({ token: invitation.enrollToken }).expect(200);
    const secret = (start.body as { secret: string }).secret;
    const done = await http()
      .post('/api/v1/admin/auth/enroll/confirm')
      .send({ token: invitation.enrollToken, password: TEST_STAFF_PASSWORD, code: codeFor(secret) })
      .expect(200);
    clock.advanceSeconds(30);
    const body = done.body as { accessToken: string; refreshToken: string; staff: { id: string } };
    return { ...body, secret, userId: invitation.userId };
  }

  function codeFor(secret: string): string {
    return hotp(base32Decode(secret), timeStep(clock.now()));
  }

  return { app, http, users, credentials, audit, enrolStaff, codeFor };
}

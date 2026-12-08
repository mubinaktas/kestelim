import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { Clock, SystemClock } from '../common/clock';
import type { Env } from '../config/env';
import { PasswordHasher } from './password-hasher';
import { PrismaStaffCredentialRepository } from './prisma/prisma-staff-credential.repository';
import { StaffAdminController } from './staff-admin.controller';
import { StaffAdminService } from './staff-admin.service';
import { StaffAuthController } from './staff-auth.controller';
import { STAFF_AUTH_CONFIG, StaffAuthConfig, StaffAuthService } from './staff-auth.service';
import { StaffCredentialRepository } from './staff-credential.repository';

@Module({
  imports: [AuthModule],
  controllers: [StaffAuthController, StaffAdminController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: StaffCredentialRepository, useClass: PrismaStaffCredentialRepository },
    { provide: PasswordHasher, useValue: new PasswordHasher() },
    {
      provide: STAFF_AUTH_CONFIG,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): StaffAuthConfig => ({
        totpEncryptionKey: config.get('TOTP_ENCRYPTION_KEY', { infer: true }),
        totpIssuer: config.get('TOTP_ISSUER', { infer: true }),
        maxFailedAttempts: 5,
        lockMinutes: 15,
        loginsPerIpPer15Min: 30,
        recoveryCodeCount: 10,
      }),
    },
    StaffAuthService,
    StaffAdminService,
  ],
  exports: [StaffAuthService],
})
export class StaffAuthModule {}

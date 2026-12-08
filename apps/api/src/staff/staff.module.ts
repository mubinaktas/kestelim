import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { Clock, SystemClock } from '../common/clock';
import { hmacSha256Hex } from '../common/crypto';
import { SecretBox } from '../common/secret-box';
import type { Env } from '../config/env';
import { PrismaStaffCredentialRepository } from './prisma/prisma-staff-credential.repository';
import { PasswordHasher } from './security/password-hasher';
import { StaffAuthController } from './staff-auth.controller';
import { STAFF_MFA_JWT, StaffAuthService } from './staff-auth.service';
import { StaffCredentialRepository } from './staff-credential.repository';
import { StaffGuard } from './staff.guard';
import { DEFAULT_STAFF_AUTH_CONFIG, STAFF_AUTH_CONFIG } from './staff.types';

/**
 * A separate JwtService for the password→code step. Its key is derived from the access-token
 * secret, so an MFA token never verifies as an access token (and vice versa).
 */
const mfaJwtProvider = {
  provide: STAFF_MFA_JWT,
  inject: [ConfigService],
  useFactory: (config: ConfigService<Env, true>) =>
    new JwtService({
      secret: hmacSha256Hex(config.get('JWT_ACCESS_SECRET', { infer: true }), 'kestelim/staff-mfa/v1'),
      signOptions: { algorithm: 'HS256', issuer: 'kestelim-api', audience: 'kestelim-staff-mfa' },
      verifyOptions: { algorithms: ['HS256'], issuer: 'kestelim-api', audience: 'kestelim-staff-mfa' },
    }),
};

const secretBoxProvider = {
  provide: SecretBox,
  inject: [ConfigService],
  useFactory: (config: ConfigService<Env, true>) => {
    const key = config.get('TOTP_ENCRYPTION_KEY', { infer: true });
    if (key) return new SecretBox(key);
    // Development/test only (env validation requires the key in staging and production).
    new Logger('StaffModule').warn('TOTP_ENCRYPTION_KEY is not set; using a key derived from JWT_ACCESS_SECRET');
    const derived = Buffer.from(
      hmacSha256Hex(config.get('JWT_ACCESS_SECRET', { infer: true }), 'kestelim/totp-dev-key/v1'),
      'hex',
    );
    return new SecretBox(derived.toString('base64'));
  },
};

@Module({
  imports: [AuthModule, AuditModule],
  controllers: [StaffAuthController],
  providers: [
    { provide: STAFF_AUTH_CONFIG, useValue: DEFAULT_STAFF_AUTH_CONFIG },
    { provide: Clock, useClass: SystemClock },
    { provide: PasswordHasher, useFactory: () => new PasswordHasher() },
    { provide: StaffCredentialRepository, useClass: PrismaStaffCredentialRepository },
    mfaJwtProvider,
    secretBoxProvider,
    StaffAuthService,
    StaffGuard,
  ],
  // AuthModule is re-exported so modules using StaffGuard can resolve its dependencies.
  exports: [StaffAuthService, StaffGuard, AuthModule, AuditModule],
})
export class StaffModule {}

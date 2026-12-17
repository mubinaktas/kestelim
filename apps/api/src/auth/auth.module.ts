import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock, SystemClock } from '../common/clock';
import type { Env } from '../config/env';
import { SmsModule } from '../sms/sms.module';
import { APP_INTEGRITY_MODE, AppIntegrityGate, AppIntegrityVerifier, IntegrityMode, NoopAppIntegrityVerifier } from './app-integrity';
import { AuthController } from './auth.controller';
import { OtpRepository, RefreshTokenRepository, UserRepository } from './auth.repositories';
import { AuthService } from './auth.service';
import { SmsOtpAuthProvider } from './sms-otp-auth.provider';
import { AUTH_CONFIG, AuthConfig } from './auth.types';
import { OtpService } from './otp.service';
import { PrismaOtpRepository } from './prisma/prisma-otp.repository';
import { PrismaRefreshTokenRepository } from './prisma/prisma-refresh-token.repository';
import { PrismaUserRepository } from './prisma/prisma-user.repository';
import { TokenService } from './token.service';

@Module({
  imports: [
    // JwtModule comes from the global AuthzModule.
    SmsModule,
  ],
  controllers: [AuthController],
  providers: [
    {
      provide: AUTH_CONFIG,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): AuthConfig => ({
        otpPepper: config.get('OTP_PEPPER', { infer: true }),
        otpTtlSeconds: config.get('OTP_TTL_SECONDS', { infer: true }),
        otpMaxAttempts: config.get('OTP_MAX_ATTEMPTS', { infer: true }),
        otpMaxPerPhonePerHour: config.get('OTP_MAX_PER_PHONE_PER_HOUR', { infer: true }),
        otpMaxPerIpPerHour: config.get('OTP_MAX_PER_IP_PER_HOUR', { infer: true }),
        accessTokenTtlSeconds: config.get('ACCESS_TOKEN_TTL_SECONDS', { infer: true }),
        refreshTokenTtlDays: config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true }),
        kvkkNoticeVersion: config.get('KVKK_NOTICE_VERSION', { infer: true }),
        staffAccessTokenTtlSeconds: config.get('STAFF_ACCESS_TOKEN_TTL_SECONDS', { infer: true }),
        staffRefreshTokenTtlHours: config.get('STAFF_REFRESH_TOKEN_TTL_HOURS', { infer: true }),
      }),
    },
    { provide: Clock, useClass: SystemClock },
    // Play Integrity / App Attest adapters replace the no-op once the store accounts exist (K-122).
    { provide: AppIntegrityVerifier, useClass: NoopAppIntegrityVerifier },
    {
      provide: APP_INTEGRITY_MODE,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): IntegrityMode => config.get('APP_INTEGRITY_MODE', { infer: true }),
    },
    AppIntegrityGate,
    { provide: OtpRepository, useClass: PrismaOtpRepository },
    { provide: RefreshTokenRepository, useClass: PrismaRefreshTokenRepository },
    { provide: UserRepository, useClass: PrismaUserRepository },
    OtpService,
    SmsOtpAuthProvider,
    TokenService,
    AuthService,
  ],
  exports: [TokenService, UserRepository, AUTH_CONFIG],
})
export class AuthModule {}

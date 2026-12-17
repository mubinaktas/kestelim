import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { normalizeTrMobile } from '../common/phone';
import { AppIntegrityGate, IntegrityPlatform } from './app-integrity';
import { UserRepository } from './auth.repositories';
import { AUTH_CONFIG, AuthConfig, DeviceInfo, TokenPair } from './auth.types';
import { SmsOtpAuthProvider } from './sms-otp-auth.provider';
import { TokenService } from './token.service';

export interface LoginResult extends TokenPair {
  user: {
    id: string;
    isNewUser: boolean;
    /** True until the user accepts the *current* KVKK notice version (CLAUDE.md §10.1). */
    kvkkConsentRequired: boolean;
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly smsOtp: SmsOtpAuthProvider,
    private readonly tokens: TokenService,
    private readonly users: UserRepository,
    private readonly clock: Clock,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
    private readonly integrityGate: AppIntegrityGate,
  ) {}

  async requestOtp(
    phone: string,
    ip: string | null,
    integrity: { token?: string; platform?: IntegrityPlatform } = {},
  ): Promise<{ phone: string; expiresInSeconds: number }> {
    // Before the SMS and before the rate-limit counters: an attestation failure costs neither (K-122).
    await this.integrityGate.check({ phoneE164: normalizeTrMobile(phone), ...integrity });
    const challenge = await this.smsOtp.start({ phone, ip });
    if (challenge.kind !== 'CODE_SENT') throw new Error('SMS provider returned a non-SMS challenge');
    return { phone: challenge.phone, expiresInSeconds: challenge.expiresInSeconds };
  }

  async verifyOtp(phone: string, code: string, device: DeviceInfo): Promise<LoginResult> {
    // Every sign-in method ends in a VerifiedIdentity (K-039); e-Devlet would plug in here.
    const identity = await this.smsOtp.complete({ phone, code });
    const { user, created } = await this.users.findOrCreateByPhone(identity.phoneE164!);
    if (user.status !== 'ACTIVE') throw new ApiError('ACCOUNT_DISABLED', HttpStatus.FORBIDDEN);

    const now = this.clock.now();
    const { id: deviceId } = await this.users.upsertDevice(user.id, device, now);
    await this.users.recordLogin(user.id, now);
    const tokens = await this.tokens.issue(user, deviceId);

    return {
      ...tokens,
      user: {
        id: user.id,
        isNewUser: created,
        kvkkConsentRequired: user.kvkkConsentAt === null || user.kvkkVersion !== this.config.kvkkNoticeVersion,
      },
    };
  }

  refresh(refreshToken: string): Promise<TokenPair> {
    return this.tokens.rotate(refreshToken);
  }

  logout(refreshToken: string): Promise<void> {
    return this.tokens.revoke(refreshToken);
  }

  async logoutAll(userId: string): Promise<void> {
    await this.tokens.revokeAllForUser(userId, 'CITIZEN');
  }
}

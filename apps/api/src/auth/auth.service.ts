import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { UserRepository } from './auth.repositories';
import { AUTH_CONFIG, AuthConfig, DeviceInfo, TokenPair } from './auth.types';
import { OtpService } from './otp.service';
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
    private readonly otp: OtpService,
    private readonly tokens: TokenService,
    private readonly users: UserRepository,
    private readonly clock: Clock,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  requestOtp(phone: string, ip: string | null): Promise<{ phone: string; expiresInSeconds: number }> {
    return this.otp.request(phone, ip);
  }

  async verifyOtp(phone: string, code: string, device: DeviceInfo): Promise<LoginResult> {
    const verifiedPhone = await this.otp.verify(phone, code);
    const { user, created } = await this.users.findOrCreateByPhone(verifiedPhone);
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

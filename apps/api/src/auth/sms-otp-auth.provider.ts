import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { AuthChallenge, AuthCompleteInput, AuthProvider, AuthStartInput, VerifiedIdentity } from './auth-provider';
import { OtpService } from './otp.service';

/** The current sign-in: phone + 6-digit SMS code (CLAUDE.md §5.1). */
@Injectable()
export class SmsOtpAuthProvider extends AuthProvider {
  readonly method = 'SMS_OTP' as const;

  constructor(private readonly otp: OtpService) {
    super();
  }

  async start(input: AuthStartInput): Promise<AuthChallenge> {
    if (!input.phone) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST);
    const sent = await this.otp.request(input.phone, input.ip);
    return { kind: 'CODE_SENT', phone: sent.phone, expiresInSeconds: sent.expiresInSeconds };
  }

  async complete(input: AuthCompleteInput): Promise<VerifiedIdentity> {
    if (!input.phone || !input.code) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST);
    const phoneE164 = await this.otp.verify(input.phone, input.code);
    return { method: 'SMS_OTP', assurance: 'LOW', phoneE164 };
  }
}

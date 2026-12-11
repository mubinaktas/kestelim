import { ApiError } from '../common/api-error';
import type { OtpService } from './otp.service';
import { SmsOtpAuthProvider } from './sms-otp-auth.provider';

describe('SmsOtpAuthProvider (K-039)', () => {
  const otp = {
    request: jest.fn().mockResolvedValue({ phone: '+905321112233', expiresInSeconds: 300 }),
    verify: jest.fn().mockResolvedValue('+905321112233'),
  };
  const provider = new SmsOtpAuthProvider(otp as unknown as OtpService);

  it('start sends a code and reports the normalised number', async () => {
    await expect(provider.start({ phone: '0532 111 22 33', ip: '10.0.0.1' })).resolves.toEqual({
      kind: 'CODE_SENT',
      phone: '+905321112233',
      expiresInSeconds: 300,
    });
    expect(otp.request).toHaveBeenCalledWith('0532 111 22 33', '10.0.0.1');
  });

  it('complete returns a low-assurance identity with the verified phone only', async () => {
    await expect(provider.complete({ phone: '0532 111 22 33', code: '123456' })).resolves.toEqual({
      method: 'SMS_OTP',
      assurance: 'LOW',
      phoneE164: '+905321112233',
    });
  });

  it('refuses incomplete input before touching the OTP store', async () => {
    otp.verify.mockClear();
    await expect(provider.complete({ phone: '0532 111 22 33' })).rejects.toBeInstanceOf(ApiError);
    await expect(provider.start({ ip: null })).rejects.toBeInstanceOf(ApiError);
    expect(otp.verify).not.toHaveBeenCalled();
  });
});

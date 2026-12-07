import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { generateNumericCode, hmacSha256Hex, safeEqualHex } from '../common/crypto';
import { SMS_TEMPLATES_TR } from '../common/messages.tr';
import { maskPhone, normalizeTrMobile } from '../common/phone';
import { SmsProvider } from '../sms/sms-provider';
import { OtpRepository } from './auth.repositories';
import { AUTH_CONFIG, AuthConfig } from './auth.types';

const HOUR_MS = 60 * 60 * 1000;
const CODE_PATTERN = /^\d{6}$/;

/**
 * SMS one-time-password flow (CLAUDE.md §5.1):
 *  - 6 digits from a CSPRNG, valid OTP_TTL_SECONDS (5 min)
 *  - stored only as HMAC(pepper, phone:code)
 *  - at most OTP_MAX_ATTEMPTS checks per code, counted atomically *before* comparing
 *  - per-phone and per-IP hourly request limits
 *  - single use; a newer code invalidates older ones
 */
@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(
    private readonly repo: OtpRepository,
    private readonly sms: SmsProvider,
    private readonly clock: Clock,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async request(rawPhone: string, ip: string | null): Promise<{ phone: string; expiresInSeconds: number }> {
    const phone = this.requirePhone(rawPhone);
    const now = this.clock.now();
    const windowStart = new Date(now.getTime() - HOUR_MS);

    // NOTE: count-then-insert can overshoot by a few under heavy concurrency; acceptable for now,
    // replaced by an atomic Redis counter in Faz 1 (docs/KARARLAR.md K-006).
    const [byPhone, byIp] = await Promise.all([
      this.repo.countCreatedSince({ phoneE164: phone }, windowStart),
      ip ? this.repo.countCreatedSince({ ip }, windowStart) : Promise.resolve(0),
    ]);
    if (byPhone >= this.config.otpMaxPerPhonePerHour || byIp >= this.config.otpMaxPerIpPerHour) {
      this.logger.warn(`OTP rate limit hit phone=${maskPhone(phone)} byPhone=${byPhone} byIp=${byIp}`);
      throw new ApiError('OTP_RATE_LIMITED', HttpStatus.TOO_MANY_REQUESTS);
    }

    const code = generateNumericCode(6);
    await this.repo.invalidateUsable(phone, now);
    await this.repo.create({
      phoneE164: phone,
      codeHash: this.hash(phone, code),
      expiresAt: new Date(now.getTime() + this.config.otpTtlSeconds * 1000),
      ip,
    });

    try {
      await this.sms.send({
        to: phone,
        body: SMS_TEMPLATES_TR.otp(code, Math.ceil(this.config.otpTtlSeconds / 60)),
      });
    } catch (err) {
      this.logger.error(`OTP SMS could not be sent to=${maskPhone(phone)}: ${err instanceof Error ? err.message : String(err)}`);
      throw new ApiError('SMS_UNAVAILABLE', HttpStatus.SERVICE_UNAVAILABLE);
    }

    return { phone, expiresInSeconds: this.config.otpTtlSeconds };
  }

  /** Returns the verified E.164 phone number, or throws an ApiError. */
  async verify(rawPhone: string, code: string): Promise<string> {
    const phone = this.requirePhone(rawPhone);
    if (typeof code !== 'string' || !CODE_PATTERN.test(code)) {
      throw new ApiError('OTP_INVALID', HttpStatus.BAD_REQUEST);
    }

    const now = this.clock.now();
    const record = await this.repo.findLatestUsable(phone);
    if (!record) throw new ApiError('OTP_INVALID', HttpStatus.BAD_REQUEST);
    if (record.expiresAt.getTime() <= now.getTime()) throw new ApiError('OTP_EXPIRED', HttpStatus.BAD_REQUEST);

    const max = this.config.otpMaxAttempts;
    const attempt = await this.repo.registerAttempt(record.id, max);
    if (attempt === null) throw new ApiError('OTP_TOO_MANY_ATTEMPTS', HttpStatus.TOO_MANY_REQUESTS);

    if (!safeEqualHex(record.codeHash, this.hash(phone, code))) {
      if (attempt >= max) throw new ApiError('OTP_TOO_MANY_ATTEMPTS', HttpStatus.TOO_MANY_REQUESTS);
      throw new ApiError('OTP_INVALID', HttpStatus.BAD_REQUEST, { attemptsLeft: max - attempt });
    }

    const consumed = await this.repo.consume(record.id, now);
    if (!consumed) throw new ApiError('OTP_INVALID', HttpStatus.BAD_REQUEST);
    return phone;
  }

  private requirePhone(raw: string): string {
    const phone = normalizeTrMobile(raw);
    if (!phone) throw new ApiError('PHONE_INVALID', HttpStatus.BAD_REQUEST);
    return phone;
  }

  private hash(phone: string, code: string): string {
    return hmacSha256Hex(this.config.otpPepper, `${phone}:${code}`);
  }
}

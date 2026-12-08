import { validateEnv } from './env';

const BASE = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  OTP_PEPPER: 'b'.repeat(32),
};
const KEY = Buffer.alloc(32, 7).toString('base64');

describe('validateEnv', () => {
  it('applies safe defaults', () => {
    const env = validateEnv(BASE);
    expect(env.NODE_ENV).toBe('development');
    expect(env.OTP_TTL_SECONDS).toBe(300);
    expect(env.OTP_MAX_ATTEMPTS).toBe(5);
    expect(env.OTP_MAX_PER_PHONE_PER_HOUR).toBe(5);
    expect(env.ACCESS_TOKEN_TTL_SECONDS).toBe(900);
    expect(env.REFRESH_TOKEN_TTL_DAYS).toBe(30);
    expect(env.TRUST_PROXY).toBe(false);
  });

  it('rejects short secrets', () => {
    expect(() => validateEnv({ ...BASE, OTP_PEPPER: 'short' })).toThrow(/OTP_PEPPER/);
  });

  it('refuses the console SMS provider in production', () => {
    expect(() => validateEnv({ ...BASE, NODE_ENV: 'production', SMS_PROVIDER: 'console' })).toThrow(
      /not allowed in production/,
    );
  });

  it('keeps the pharmacy scraper off by default', () => {
    const env = validateEnv(BASE);
    expect(env.PHARMACY_SCRAPER_ENABLED).toBe(false);
    expect(env.PHARMACY_DISTRICT).toBe('KESTEL');
    expect(env.PHARMACY_STALE_AFTER_HOURS).toBe(24);
  });

  it('refuses the pharmacy scraper in production without a permission reference', () => {
    const prod = { ...BASE, NODE_ENV: 'production', SMS_PROVIDER: 'console', PHARMACY_SCRAPER_ENABLED: 'true' };
    expect(() => validateEnv(prod)).toThrow(/PHARMACY_SOURCE_PERMISSION_REF/);
    expect(() => validateEnv({ ...prod, PHARMACY_SOURCE_PERMISSION_REF: '   ' })).toThrow(/PHARMACY_SOURCE_PERMISSION_REF/);
  });

  it('allows the pharmacy scraper in staging without a permission reference', () => {
    const staging = { ...BASE, NODE_ENV: 'staging', PHARMACY_SCRAPER_ENABLED: 'true', TOTP_ENCRYPTION_KEY: KEY };
    expect(validateEnv(staging).PHARMACY_SCRAPER_ENABLED).toBe(true);
  });

  it('requires a 32-byte TOTP encryption key outside development and test', () => {
    expect(validateEnv(BASE).TOTP_ENCRYPTION_KEY).toBeUndefined();
    expect(validateEnv(BASE).STAFF_REFRESH_TOKEN_TTL_HOURS).toBe(12);
    expect(() => validateEnv({ ...BASE, NODE_ENV: 'staging' })).toThrow(/TOTP_ENCRYPTION_KEY/);
    expect(() => validateEnv({ ...BASE, TOTP_ENCRYPTION_KEY: Buffer.alloc(16).toString('base64') })).toThrow(
      /32 bytes/,
    );
    expect(validateEnv({ ...BASE, NODE_ENV: 'staging', TOTP_ENCRYPTION_KEY: KEY }).TOTP_ENCRYPTION_KEY).toBe(KEY);
  });

  it('parses CORS origins', () => {
    expect(validateEnv({ ...BASE, CORS_ORIGINS: 'http://a.test, http://b.test' }).CORS_ORIGINS).toEqual([
      'http://a.test',
      'http://b.test',
    ]);
  });
});

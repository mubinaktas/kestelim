import { validateEnv } from './env';

const BASE = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  OTP_PEPPER: 'b'.repeat(32),
  TOTP_ENCRYPTION_KEY: 'c'.repeat(32),
};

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
    expect(env.KVKK_NOTICE_VERSION).toBe('1.0');
    expect(env.ACCOUNT_ANONYMIZE_AFTER_DAYS).toBe(30);
    expect(env.JOBS_ENABLED).toBe(true);
    expect(validateEnv({ ...BASE, JOBS_ENABLED: 'false' }).JOBS_ENABLED).toBe(false);
  });

  it('rejects short secrets', () => {
    expect(() => validateEnv({ ...BASE, OTP_PEPPER: 'short' })).toThrow(/OTP_PEPPER/);
  });

  it('refuses the console SMS provider in production', () => {
    expect(() => validateEnv({ ...BASE, NODE_ENV: 'production', SMS_PROVIDER: 'console' })).toThrow(
      /not allowed in production/,
    );
  });

  it('parses CORS origins', () => {
    expect(validateEnv({ ...BASE, CORS_ORIGINS: 'http://a.test, http://b.test' }).CORS_ORIGINS).toEqual([
      'http://a.test',
      'http://b.test',
    ]);
  });
});

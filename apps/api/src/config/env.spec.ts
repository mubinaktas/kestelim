import { validateEnv } from './env';

const BASE = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  OTP_PEPPER: 'b'.repeat(32),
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

  it('keeps photo storage off by default and needs bucket + keys for S3', () => {
    expect(validateEnv(BASE).STORAGE_DRIVER).toBe('disabled');
    expect(() => validateEnv({ ...BASE, STORAGE_DRIVER: 's3' })).toThrow(/S3_BUCKET/);
    const env = validateEnv({
      ...BASE,
      STORAGE_DRIVER: 's3',
      S3_ENDPOINT: 'http://localhost:9000',
      S3_BUCKET: 'kestelim-dev',
      S3_ACCESS_KEY_ID: 'dev',
      S3_SECRET_ACCESS_KEY: 'dev-secret',
      S3_FORCE_PATH_STYLE: 'true',
    });
    expect(env).toMatchObject({ S3_ENDPOINT: 'http://localhost:9000', S3_FORCE_PATH_STYLE: true, S3_REGION: 'us-east-1' });
    expect(() => validateEnv({ ...BASE, S3_ENDPOINT: 'not a url' })).toThrow(/S3_ENDPOINT/);
  });
});

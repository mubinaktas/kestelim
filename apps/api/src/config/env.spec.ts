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
    expect(validateEnv({ ...BASE, NODE_ENV: 'staging', PHARMACY_SCRAPER_ENABLED: 'true' }).PHARMACY_SCRAPER_ENABLED).toBe(true);
  });

  it('accepts an http(s) media base URL and treats blank as unset', () => {
    expect(validateEnv({ ...BASE, MEDIA_PUBLIC_BASE_URL: 'https://cdn.example.test/media' }).MEDIA_PUBLIC_BASE_URL).toBe(
      'https://cdn.example.test/media',
    );
    expect(validateEnv({ ...BASE, MEDIA_PUBLIC_BASE_URL: '  ' }).MEDIA_PUBLIC_BASE_URL).toBeUndefined();
    expect(() => validateEnv({ ...BASE, MEDIA_PUBLIC_BASE_URL: 'ftp://cdn.example.test' })).toThrow(/MEDIA_PUBLIC_BASE_URL/);
  });

  it('parses CORS origins', () => {
    expect(validateEnv({ ...BASE, CORS_ORIGINS: 'http://a.test, http://b.test' }).CORS_ORIGINS).toEqual([
      'http://a.test',
      'http://b.test',
    ]);
  });

  it('accepts only exact CORS origins; https only in production (K-101)', () => {
    for (const bad of ['*', 'https://*.example.test', 'https://panel.example.test/', 'https://panel.example.test/x', 'panel.example.test']) {
      expect(() => validateEnv({ ...BASE, CORS_ORIGINS: bad })).toThrow(/CORS_ORIGINS/);
    }
    expect(validateEnv({ ...BASE, CORS_ORIGINS: 'http://localhost:3001' }).CORS_ORIGINS).toEqual(['http://localhost:3001']);
    const prod = { ...BASE, NODE_ENV: 'production', SMS_PROVIDER: 'console' };
    expect(() => validateEnv({ ...prod, CORS_ORIGINS: 'http://panel.example.test' })).toThrow(/CORS_ORIGINS/);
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

  it('bounds the database pool size (K-124)', () => {
    expect(validateEnv(BASE).DATABASE_POOL_MAX).toBe(10);
    expect(validateEnv({ ...BASE, DATABASE_POOL_MAX: '40' }).DATABASE_POOL_MAX).toBe(40);
    expect(() => validateEnv({ ...BASE, DATABASE_POOL_MAX: '0' })).toThrow(/DATABASE_POOL_MAX/);
    expect(() => validateEnv({ ...BASE, DATABASE_POOL_MAX: '500' })).toThrow(/DATABASE_POOL_MAX/);
  });

  it('accepts only redis:// URLs for the job queue', () => {
    expect(validateEnv(BASE).REDIS_URL).toBeUndefined();
    expect(validateEnv({ ...BASE, REDIS_URL: 'redis://localhost:6379' }).REDIS_URL).toBe('redis://localhost:6379');
    expect(() => validateEnv({ ...BASE, REDIS_URL: 'http://localhost:6379' })).toThrow(/REDIS_URL/);
  });
});

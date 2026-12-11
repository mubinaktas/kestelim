import { isIP } from 'node:net';
import { z } from 'zod';

const bool = z
  .enum(['true', 'false', '1', '0'])
  .optional()
  .transform((v) => v === 'true' || v === '1');

const secret = z.string().min(32, 'must be at least 32 characters');

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    /**
     * Which proxies may set X-Forwarded-For (Express "trust proxy", K-103): "false" (default),
     * "true" (= 1 hop), a hop count, or a comma list of IPs/CIDRs and the names
     * loopback / linklocal / uniquelocal. With load balancer → panel → API, list the internal
     * ranges so the citizen's / staff member's IP reaches rate limits and the audit log.
     */
    TRUST_PROXY: z
      .string()
      .optional()
      .transform((v, ctx): boolean | number | string[] => {
        const raw = (v ?? '').trim();
        if (raw === '' || raw === 'false' || raw === '0') return false;
        if (raw === 'true') return 1;
        if (/^\d+$/.test(raw)) return Number(raw);
        const list = raw.split(',').map((x) => x.trim()).filter(Boolean);
        const bad = list.filter((x) => !isTrustedProxyEntry(x));
        if (bad.length) ctx.addIssue({ code: 'custom', message: `not an IP, CIDR or loopback/linklocal/uniquelocal: ${bad.join(', ')}` });
        return list;
      }),
    DATABASE_URL: z.string().min(1),
    JWT_ACCESS_SECRET: secret,
    OTP_PEPPER: secret,
    SMS_PROVIDER: z.enum(['console']).default('console'),
    SMS_FALLBACK_PROVIDER: z
      .enum(['console', ''])
      .optional()
      .transform((v) => (v ? v : undefined)),
    CORS_ORIGINS: z
      .string()
      .default('')
      .transform((v) =>
        v
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    OTP_TTL_SECONDS: z.coerce.number().int().positive().default(300),
    OTP_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
    OTP_MAX_PER_PHONE_PER_HOUR: z.coerce.number().int().positive().default(5),
    OTP_MAX_PER_IP_PER_HOUR: z.coerce.number().int().positive().default(20),
    ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
    STAFF_ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(600),
    STAFF_REFRESH_TOKEN_TTL_HOURS: z.coerce.number().int().positive().default(12),
    /** Encrypts staff TOTP secrets at rest (AES-256-GCM, key = SHA-256 of this value). */
    TOTP_ENCRYPTION_KEY: secret,
    /** Issuer label shown in authenticator apps. */
    TOTP_ISSUER: z.string().min(1).max(40).default('KESTELIM Panel'),
    /** Current KVKK notice (aydınlatma metni) version; bumping it asks every user to re-accept. */
    KVKK_NOTICE_VERSION: z
      .string()
      .regex(/^[0-9A-Za-z.-]{1,32}$/)
      .default('1.0'),
    /** Deleted accounts are anonymized this many days after deletion (CLAUDE.md §10.1). */
    ACCOUNT_ANONYMIZE_AFTER_DAYS: z.coerce.number().int().positive().default(30),
    /** Runs in-process scheduled jobs (retention). Turn off on extra replicas if desired; a DB lock prevents double runs. */
    JOBS_ENABLED: z
      .enum(['true', 'false', '1', '0'])
      .default('true')
      .transform((v) => v === 'true' || v === '1'),
    // Duty pharmacies (CLAUDE.md §6.5, docs/KARARLAR.md K-018)
    PHARMACY_SCRAPER_ENABLED: bool,
    PHARMACY_SOURCE_PERMISSION_REF: z
      .string()
      .optional()
      .transform((v) => (v?.trim() ? v.trim() : undefined)),
    PHARMACY_SOURCE_USER_AGENT: z.string().min(8).default('KESTELIM/0.1 (Kestel hemsehri uygulamasi)'),
    PHARMACY_DISTRICT: z.string().min(2).default('KESTEL'),
    PHARMACY_STALE_AFTER_HOURS: z.coerce.number().int().positive().default(24),
    // Object storage for photos (S3 API; MinIO in dev — docs/KARARLAR.md K-019, K-046).
    STORAGE_DRIVER: z.enum(['disabled', 's3']).default('disabled'),
    S3_ENDPOINT: z
      .string()
      .optional()
      .transform((v) => (v ? v : undefined))
      .pipe(z.url().optional()),
    S3_REGION: z.string().default('us-east-1'),
    S3_BUCKET: z.string().optional(),
    S3_ACCESS_KEY_ID: z.string().optional(),
    S3_SECRET_ACCESS_KEY: z.string().optional(),
    S3_FORCE_PATH_STYLE: bool,
    // Public base URL of the media bucket/CDN (gallery photos). Unset: photos are listed without a URL.
    MEDIA_PUBLIC_BASE_URL: z
      .string()
      .optional()
      .transform((v) => (v?.trim() ? v.trim() : undefined))
      .pipe(z.url({ protocol: /^https?$/ }).optional()),
  })
  .superRefine((env, ctx) => {
    if (env.STORAGE_DRIVER === 's3') {
      for (const key of ['S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'] as const) {
        if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'required when STORAGE_DRIVER=s3' });
      }
    }
    if (env.NODE_ENV === 'production' && (env.SMS_PROVIDER === 'console' || env.SMS_FALLBACK_PROVIDER === 'console')) {
      ctx.addIssue({
        code: 'custom',
        path: ['SMS_PROVIDER'],
        message: 'ConsoleSmsProvider prints OTP codes to logs and is not allowed in production',
      });
    }
    if (env.NODE_ENV === 'production' && env.PHARMACY_SCRAPER_ENABLED && !env.PHARMACY_SOURCE_PERMISSION_REF) {
      ctx.addIssue({
        code: 'custom',
        path: ['PHARMACY_SOURCE_PERMISSION_REF'],
        message:
          'reading the pharmacy source automatically in production needs written permission (docs/KARARLAR.md K-018); set this to its reference',
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

/** Used by ConfigModule.validate — fails fast at boot with a readable message. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }
  return result.data;
}

function isTrustedProxyEntry(value: string): boolean {
  if (['loopback', 'linklocal', 'uniquelocal'].includes(value)) return true;
  const [ip, bits, extra] = value.split('/');
  if (extra !== undefined) return false;
  const version = isIP(ip);
  if (!version) return false;
  if (bits === undefined) return true;
  const n = Number(bits);
  return /^\d+$/.test(bits) && n <= (version === 4 ? 32 : 128);
}

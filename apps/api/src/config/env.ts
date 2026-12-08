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
    TRUST_PROXY: bool,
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
  })
  .superRefine((env, ctx) => {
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

import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import type { Role, TokenPair } from '../auth/auth.types';
import { TokenService } from '../auth/token.service';
import { STAFF_ROLES } from '../authz/principal';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { hmacSha256Hex } from '../common/crypto';
import { checkPassword } from './password-policy';
import { PasswordHasher } from './password-hasher';
import { SecretBox } from './secret-box';
import { StaffCredentialRecord, StaffCredentialRepository } from './staff-credential.repository';
import { base32Encode, generateTotpSecret, otpauthUrl, verifyTotp } from './totp';
import { RateLimiter } from '../rate-limit/rate-limiter';

export const STAFF_AUTH_CONFIG = Symbol('STAFF_AUTH_CONFIG');

export interface StaffAuthConfig {
  totpEncryptionKey: string;
  totpIssuer: string;
  maxFailedAttempts: number;
  lockMinutes: number;
  loginsPerIpPer15Min: number;
  recoveryCodeCount: number;
}

type ChallengeStage = 'setup' | 'verify';

interface ChallengeClaims {
  sub: string;
  typ: 'staff_challenge';
  stage: ChallengeStage;
  /** password_changed_at (ms): a password change kills open challenges. */
  pca: number;
}

export interface LoginStep {
  next: 'TOTP_SETUP' | 'TOTP_VERIFY';
  challengeToken: string;
  challengeExpiresIn: number;
}

export interface RequestMeta {
  ip: string | null;
  userAgent: string | null;
}

const LOGIN_IP_WINDOW_MS = 15 * 60 * 1000;
const CHALLENGE_TTL: Record<ChallengeStage, number> = { setup: 15 * 60, verify: 5 * 60 };

/**
 * Panel login (CLAUDE.md §8.2, docs/KARARLAR.md K-020, K-030):
 * e-mail + argon2id password → short-lived challenge → TOTP (or one recovery code) → staff tokens.
 * A staff session can only be created here; TOTP setup is forced on first login.
 */
@Injectable()
export class StaffAuthService {
  private readonly logger = new Logger(StaffAuthService.name);
  private readonly box: SecretBox;
  private dummyHash: Promise<string> | null = null;

  constructor(
    private readonly repo: StaffCredentialRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
    @Inject(STAFF_AUTH_CONFIG) private readonly config: StaffAuthConfig,
    private readonly limiter: RateLimiter,
  ) {
    this.box = new SecretBox(config.totpEncryptionKey);
  }

  // ───────────── login ─────────────

  async login(rawEmail: string, password: string, meta: RequestMeta): Promise<LoginStep> {
    const now = this.clock.now();
    // Shared across replicas through Redis, per process without it (K-125); the per-account lock is the real brake.
    if (meta.ip && !(await this.limiter.hit('staff-login-ip', meta.ip, this.config.loginsPerIpPer15Min, LOGIN_IP_WINDOW_MS)).allowed) {
      throw new ApiError('RATE_LIMITED', HttpStatus.TOO_MANY_REQUESTS);
    }

    const email = normalizeEmail(rawEmail);
    const cred = await this.repo.findByEmail(email);
    if (!cred) {
      // Same work as a real check, so response time does not reveal which e-mails exist.
      await this.hasher.verify(await this.getDummyHash(), password);
      await this.audit.recordSafe({ actorId: null, action: 'STAFF_LOGIN_FAILED', entity: 'staff_credential', diff: { reason: 'unknown_email' }, ...meta });
      throw invalidCredentials();
    }
    this.assertNotLocked(cred, now);

    const passwordOk = await this.hasher.verify(cred.passwordHash, password);
    if (!passwordOk || !isActiveStaff(cred)) {
      await this.fail(cred, passwordOk ? 'inactive' : 'bad_password', meta);
      throw invalidCredentials();
    }

    const stage: ChallengeStage = cred.totpEnabledAt ? 'verify' : 'setup';
    return {
      next: stage === 'setup' ? 'TOTP_SETUP' : 'TOTP_VERIFY',
      challengeToken: await this.signChallenge(cred, stage),
      challengeExpiresIn: CHALLENGE_TTL[stage],
    };
  }

  /** First login: create (or re-create) the pending TOTP secret for the authenticator app. */
  async beginTotpSetup(challengeToken: string): Promise<{ secret: string; otpauthUrl: string }> {
    const cred = await this.readChallenge(challengeToken, 'setup');
    this.assertNotLocked(cred, this.clock.now());
    if (cred.totpEnabledAt) throw new ApiError('TOTP_ALREADY_ENABLED', HttpStatus.CONFLICT);
    const secret = generateTotpSecret();
    if (!(await this.repo.setPendingTotp(cred.id, this.box.seal(secret)))) {
      throw new ApiError('TOTP_ALREADY_ENABLED', HttpStatus.CONFLICT);
    }
    return { secret, otpauthUrl: otpauthUrl(secret, cred.email, this.config.totpIssuer) };
  }

  /** First login: prove the authenticator works → TOTP on, recovery codes shown once, session starts. */
  async activateTotp(challengeToken: string, code: string, meta: RequestMeta): Promise<TokenPair & { recoveryCodes: string[] }> {
    const cred = await this.readChallenge(challengeToken, 'setup');
    const now = this.clock.now();
    // A lock stops every step that checks a secret, not only the first one (K-170).
    this.assertNotLocked(cred, now);
    if (cred.totpEnabledAt) throw new ApiError('TOTP_ALREADY_ENABLED', HttpStatus.CONFLICT);
    if (!cred.totpSecretEnc) throw new ApiError('CHALLENGE_INVALID', HttpStatus.UNAUTHORIZED);

    const step = verifyTotp(this.box.open(cred.totpSecretEnc), code, now, null);
    if (step === null) {
      await this.fail(cred, 'bad_totp_setup', meta);
      throw new ApiError('TOTP_INVALID', HttpStatus.UNAUTHORIZED);
    }
    const recoveryCodes = this.newRecoveryCodes();
    if (!(await this.repo.enableTotp(cred.id, step, now, recoveryCodes.map((c) => this.hashRecoveryCode(c))))) {
      throw new ApiError('TOTP_ALREADY_ENABLED', HttpStatus.CONFLICT);
    }
    await this.audit.record({ actorId: cred.userId, action: 'STAFF_TOTP_ENABLED', entity: 'staff_credential', entityId: cred.id, ...meta });
    return { ...(await this.startSession(cred, meta, 'totp_setup')), recoveryCodes };
  }

  /** Every later login: the 6-digit code, or one single-use recovery code. */
  async verifySecondFactor(
    challengeToken: string,
    input: { code?: string; recoveryCode?: string },
    meta: RequestMeta,
  ): Promise<TokenPair & { recoveryCodesLeft?: number }> {
    const cred = await this.readChallenge(challengeToken, 'verify');
    const now = this.clock.now();
    this.assertNotLocked(cred, now);
    if (!cred.totpEnabledAt || !cred.totpSecretEnc) throw new ApiError('CHALLENGE_INVALID', HttpStatus.UNAUTHORIZED);

    if (input.recoveryCode) {
      if (!(await this.repo.consumeRecoveryCode(cred.id, this.hashRecoveryCode(input.recoveryCode), now))) {
        await this.fail(cred, 'bad_recovery_code', meta);
        throw new ApiError('TOTP_INVALID', HttpStatus.UNAUTHORIZED);
      }
      await this.audit.record({ actorId: cred.userId, action: 'STAFF_RECOVERY_CODE_USED', entity: 'staff_credential', entityId: cred.id, ...meta });
      const tokens = await this.startSession(cred, meta, 'recovery_code');
      return { ...tokens, recoveryCodesLeft: await this.repo.countUnusedRecoveryCodes(cred.id) };
    }

    const step = verifyTotp(this.box.open(cred.totpSecretEnc), input.code ?? '', now, cred.totpLastStep);
    if (step === null || !(await this.repo.advanceTotpStep(cred.id, step))) {
      await this.fail(cred, 'bad_totp', meta);
      throw new ApiError('TOTP_INVALID', HttpStatus.UNAUTHORIZED);
    }
    return this.startSession(cred, meta, 'totp');
  }

  refresh(refreshToken: string): Promise<TokenPair> {
    return this.tokens.rotate(refreshToken, 'STAFF');
  }

  logout(refreshToken: string): Promise<void> {
    return this.tokens.revoke(refreshToken, 'STAFF');
  }

  // ───────────── signed-in staff ─────────────

  async changePassword(userId: string, current: string, next: string, meta: RequestMeta): Promise<void> {
    const cred = await this.mustFindByUser(userId);
    this.assertNotLocked(cred, this.clock.now());
    if (!(await this.hasher.verify(cred.passwordHash, current))) {
      await this.fail(cred, 'bad_password_change', meta);
      throw invalidCredentials();
    }
    this.assertPolicy(next, cred.email, cred.user.fullName);
    if (await this.hasher.verify(cred.passwordHash, next)) {
      throw new ApiError('PASSWORD_POLICY', HttpStatus.BAD_REQUEST, { violations: ['SAME_AS_CURRENT'] });
    }
    await this.repo.setPassword(cred.id, await this.hasher.hash(next), this.clock.now());
    const revoked = await this.tokens.revokeAllForUser(userId, 'STAFF');
    await this.audit.record({ actorId: userId, action: 'STAFF_PASSWORD_CHANGED', entity: 'staff_credential', entityId: cred.id, diff: { sessionsRevoked: revoked }, ...meta });
  }

  async regenerateRecoveryCodes(userId: string, code: string, meta: RequestMeta): Promise<{ recoveryCodes: string[] }> {
    const cred = await this.mustFindByUser(userId);
    this.assertNotLocked(cred, this.clock.now());
    if (!cred.totpSecretEnc || !cred.totpEnabledAt) throw new ApiError('CHALLENGE_INVALID', HttpStatus.UNAUTHORIZED);
    const step = verifyTotp(this.box.open(cred.totpSecretEnc), code, this.clock.now(), cred.totpLastStep);
    if (step === null || !(await this.repo.advanceTotpStep(cred.id, step))) {
      await this.fail(cred, 'bad_totp', meta);
      throw new ApiError('TOTP_INVALID', HttpStatus.UNAUTHORIZED);
    }
    const recoveryCodes = this.newRecoveryCodes();
    await this.repo.replaceRecoveryCodes(cred.id, recoveryCodes.map((c) => this.hashRecoveryCode(c)));
    await this.audit.record({ actorId: userId, action: 'STAFF_RECOVERY_CODES_REGENERATED', entity: 'staff_credential', entityId: cred.id, ...meta });
    return { recoveryCodes };
  }

  async me(userId: string, unitIds: readonly string[]) {
    const cred = await this.mustFindByUser(userId);
    return {
      id: cred.userId,
      email: cred.email,
      fullName: cred.user.fullName,
      role: cred.user.role,
      unitIds: [...unitIds],
      totpEnabled: cred.totpEnabledAt !== null,
      mustChangePassword: cred.mustChangePassword,
      recoveryCodesLeft: await this.repo.countUnusedRecoveryCodes(cred.id),
    };
  }

  /** Used by the bootstrap script and the admin user-management endpoints. */
  async createStaff(input: { email: string; fullName: string; role: Role; password: string; unitIds?: string[] }): Promise<{ userId: string }> {
    if (!STAFF_ROLES.includes(input.role)) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { role: input.role });
    const email = normalizeEmail(input.email);
    this.assertPolicy(input.password, email, input.fullName);
    if (await this.repo.findByEmail(email)) throw new ApiError('EMAIL_TAKEN', HttpStatus.CONFLICT);
    return this.repo.createStaff({
      email,
      fullName: input.fullName.trim(),
      role: input.role,
      passwordHash: await this.hasher.hash(input.password),
      unitIds: input.unitIds ?? [],
      at: this.clock.now(),
    });
  }

  // ───────────── internals ─────────────

  private assertPolicy(password: string, email: string, fullName: string | null): void {
    const violations = checkPassword(password, { email, fullName });
    if (violations.length) throw new ApiError('PASSWORD_POLICY', HttpStatus.BAD_REQUEST, { violations });
  }

  private assertNotLocked(cred: StaffCredentialRecord, now: Date): void {
    if (cred.lockedUntil && cred.lockedUntil > now) {
      throw new ApiError('STAFF_ACCOUNT_LOCKED', HttpStatus.LOCKED, { lockedUntil: cred.lockedUntil.toISOString() });
    }
  }

  private async fail(cred: StaffCredentialRecord, reason: string, meta: RequestMeta): Promise<void> {
    const { locked } = await this.repo.registerFailure(
      cred.id,
      this.clock.now(),
      this.config.maxFailedAttempts,
      this.config.lockMinutes * 60_000,
    );
    await this.audit.recordSafe({
      actorId: null,
      action: locked ? 'STAFF_ACCOUNT_LOCKED' : 'STAFF_LOGIN_FAILED',
      entity: 'staff_credential',
      entityId: cred.id,
      diff: { reason },
      ...meta,
    });
    if (locked) this.logger.warn(`Staff account locked credential=${cred.id}`);
  }

  private async startSession(cred: StaffCredentialRecord, meta: RequestMeta, method: string): Promise<TokenPair> {
    await this.repo.recordSuccessfulLogin(cred.id, this.clock.now());
    await this.audit.record({ actorId: cred.userId, action: 'STAFF_LOGIN_SUCCEEDED', entity: 'staff_credential', entityId: cred.id, diff: { method }, ...meta });
    return this.tokens.issue({ id: cred.userId, role: cred.user.role, status: cred.user.status, kvkkConsentAt: null, kvkkVersion: null }, null, undefined, 'STAFF');
  }

  private signChallenge(cred: StaffCredentialRecord, stage: ChallengeStage): Promise<string> {
    const claims: ChallengeClaims = { sub: cred.userId, typ: 'staff_challenge', stage, pca: cred.passwordChangedAt.getTime() };
    return this.jwt.signAsync(claims, { expiresIn: CHALLENGE_TTL[stage] });
  }

  private async readChallenge(token: string, stage: ChallengeStage): Promise<StaffCredentialRecord> {
    let claims: ChallengeClaims;
    try {
      claims = await this.jwt.verifyAsync<ChallengeClaims>(token);
    } catch {
      throw new ApiError('CHALLENGE_INVALID', HttpStatus.UNAUTHORIZED);
    }
    if (claims.typ !== 'staff_challenge' || claims.stage !== stage) throw new ApiError('CHALLENGE_INVALID', HttpStatus.UNAUTHORIZED);
    const cred = await this.repo.findByUserId(claims.sub);
    if (!cred || !isActiveStaff(cred) || cred.passwordChangedAt.getTime() !== claims.pca) {
      throw new ApiError('CHALLENGE_INVALID', HttpStatus.UNAUTHORIZED);
    }
    return cred;
  }

  private async mustFindByUser(userId: string): Promise<StaffCredentialRecord> {
    const cred = await this.repo.findByUserId(userId);
    if (!cred) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return cred;
  }

  private newRecoveryCodes(): string[] {
    return Array.from({ length: this.config.recoveryCodeCount }, () => {
      const raw = base32Encode(randomBytes(7)).slice(0, 10).toLowerCase();
      return `${raw.slice(0, 5)}-${raw.slice(5)}`;
    });
  }

  private hashRecoveryCode(code: string): string {
    return hmacSha256Hex(this.config.totpEncryptionKey, `recovery:${code.toLowerCase().replace(/[^a-z2-7]/g, '')}`);
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.hasher.hash(randomBytes(16).toString('hex'));
    return this.dummyHash;
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isActiveStaff(cred: StaffCredentialRecord): boolean {
  return cred.user.status === 'ACTIVE' && STAFF_ROLES.includes(cred.user.role);
}

function invalidCredentials(): ApiError {
  return new ApiError('INVALID_CREDENTIALS', HttpStatus.UNAUTHORIZED);
}

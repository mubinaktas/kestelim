import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRepository } from '../auth/auth.repositories';
import { AuthUser, isStaffRole, StaffRole, TokenPair } from '../auth/auth.types';
import { TokenService } from '../auth/token.service';
import { AuditLogRepository } from '../audit/audit.repository';
import { AuditEntry, RequestMeta } from '../audit/audit.types';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { generateOpaqueToken, sha256Hex } from '../common/crypto';
import { SecretBox } from '../common/secret-box';
import { dummyHash, PasswordHasher } from './security/password-hasher';
import { checkPassword } from './security/password-policy';
import { generateTotpSecret, otpauthUri, verifyTotp } from './security/totp';
import { StaffCredentialRepository } from './staff-credential.repository';
import {
  normalizeEmail,
  STAFF_AUTH_CONFIG,
  StaffAccount,
  StaffAuthConfig,
  StaffInvitation,
  StaffLoginResult,
  StaffProfile,
} from './staff.types';

/** JWT `typ` of the short-lived token that links the password step to the code step. */
const MFA_TOKEN_TYPE = 'staff-mfa';
/** Signing key namespace for MFA tokens (see StaffModule): they never verify as access tokens. */
export const STAFF_MFA_JWT = Symbol('STAFF_MFA_JWT');

const ENTITY = 'staff_credential';
const HOUR_MS = 60 * 60 * 1000;

type FailureReason = 'UNKNOWN_EMAIL' | 'NOT_ENROLLED' | 'LOCKED' | 'BAD_PASSWORD' | 'BAD_CODE' | 'DISABLED';

/**
 * Staff panel sign-in (CLAUDE.md §8.2): e-mail + password, then a TOTP code — two factors on every
 * login, no "remember this device". Accounts are created by invitation; the invitee sets the
 * password and pairs an authenticator app through a one-time enrolment link.
 */
@Injectable()
export class StaffAuthService {
  private readonly logger = new Logger(StaffAuthService.name);
  private dummy?: Promise<string>;

  constructor(
    private readonly credentials: StaffCredentialRepository,
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
    @Inject(STAFF_MFA_JWT) private readonly mfaJwt: JwtService,
    private readonly hasher: PasswordHasher,
    private readonly box: SecretBox,
    private readonly audit: AuditLogRepository,
    private readonly clock: Clock,
    @Inject(STAFF_AUTH_CONFIG) private readonly config: StaffAuthConfig,
  ) {}

  /** Creates an account or resets its credentials; returns the one-time enrolment token. */
  async invite(
    input: { email: string; fullName: string; role: StaffRole },
    actor: { actorId: string | null } & Partial<RequestMeta>,
  ): Promise<StaffInvitation> {
    const email = normalizeEmail(input.email);
    if (!isStaffRole(input.role)) throw new Error('citizens cannot be invited to the staff panel');
    const now = this.clock.now();
    const enrollToken = generateOpaqueToken();
    const expiresAt = new Date(now.getTime() + this.config.enrollTtlHours * HOUR_MS);
    const { userId, created } = await this.credentials.upsertInvite({
      email,
      fullName: input.fullName.trim(),
      role: input.role,
      enrollTokenHash: sha256Hex(enrollToken),
      enrollExpiresAt: expiresAt,
    });
    if (!created) await this.tokens.revokeAllSessions(userId, 'STAFF');
    await this.record(
      { actorId: actor.actorId, action: 'STAFF_INVITED', entityId: userId, diff: { role: input.role, reset: !created } },
      actor,
      now,
    );
    return { userId, email, role: input.role, enrollToken, expiresAt, created };
  }

  /** Enrolment step 1: a fresh TOTP seed for the authenticator app (shown as QR + text). */
  async startEnrollment(token: string): Promise<{ email: string; secret: string; otpauthUri: string }> {
    const account = await this.enrollableAccount(token);
    const secret = generateTotpSecret();
    await this.credentials.setPendingTotp(account.userId, this.box.seal(secret, account.userId));
    return { email: account.email, secret, otpauthUri: otpauthUri(secret, account.email) };
  }

  /** Enrolment step 2: password + first code from the app; signs the person in. */
  async completeEnrollment(token: string, password: string, code: string, meta: RequestMeta): Promise<StaffLoginResult> {
    const account = await this.enrollableAccount(token);
    const problem = checkPassword(password, account.email);
    if (problem) throw new ApiError('PASSWORD_WEAK', HttpStatus.BAD_REQUEST, { reason: problem });
    if (!account.totpSecretEnc) throw new ApiError('STAFF_ENROLL_INVALID', HttpStatus.BAD_REQUEST);

    const now = this.clock.now();
    const step = verifyTotp(this.box.open(account.totpSecretEnc, account.userId), code, now);
    if (step === null) throw new ApiError('TOTP_INVALID', HttpStatus.BAD_REQUEST);

    const passwordHash = await this.hasher.hash(password);
    const done = await this.credentials.completeEnrollment(account.userId, sha256Hex(token), {
      passwordHash,
      totpStep: step,
      at: now,
    });
    if (!done) throw new ApiError('STAFF_ENROLL_INVALID', HttpStatus.BAD_REQUEST);

    await this.record({ actorId: account.userId, action: 'STAFF_ENROLLED', entityId: account.userId }, meta, now);
    return this.signIn(account, now);
  }

  /** Login step 1: password. Returns a short-lived token for the code step, never a session. */
  async login(emailInput: string, password: string, meta: RequestMeta): Promise<{ mfaToken: string; mfaExpiresIn: number }> {
    const now = this.clock.now();
    const account = await this.credentials.findByEmail(normalizeEmail(emailInput));

    if (!account?.passwordHash || !account.totpEnabledAt) {
      // Same work as a real check so response time does not reveal which e-mails exist.
      await this.hasher.verify(password, await this.dummyHash());
      return this.reject(account, account ? 'NOT_ENROLLED' : 'UNKNOWN_EMAIL', meta, now);
    }
    if (this.isLocked(account, now)) return this.reject(account, 'LOCKED', meta, now);

    if (!(await this.hasher.verify(password, account.passwordHash))) {
      return this.failAttempt(account, 'BAD_PASSWORD', meta, now);
    }
    this.assertActive(account);

    if (this.hasher.needsRehash(account.passwordHash)) {
      await this.credentials.updatePasswordHash(account.userId, await this.hasher.hash(password));
    }
    const mfaToken = await this.mfaJwt.signAsync(
      { sub: account.userId, typ: MFA_TOKEN_TYPE },
      { expiresIn: this.config.mfaTtlSeconds },
    );
    return { mfaToken, mfaExpiresIn: this.config.mfaTtlSeconds };
  }

  /** Login step 2: the authenticator code. Each code (time step) is accepted at most once. */
  async verifyCode(mfaToken: string, code: string, meta: RequestMeta): Promise<StaffLoginResult> {
    const userId = await this.mfaSubject(mfaToken);
    const now = this.clock.now();
    const account = await this.credentials.findByUserId(userId);
    if (!account?.totpSecretEnc || !account.totpEnabledAt) {
      throw new ApiError('STAFF_MFA_EXPIRED', HttpStatus.UNAUTHORIZED);
    }
    if (this.isLocked(account, now)) return this.reject(account, 'LOCKED', meta, now);

    const step = verifyTotp(this.box.open(account.totpSecretEnc, account.userId), code, now);
    if (step === null || !(await this.credentials.acceptTotpStep(account.userId, step))) {
      return this.failAttempt(account, 'BAD_CODE', meta, now);
    }
    this.assertActive(account);

    await this.credentials.resetFailures(account.userId);
    await this.record({ actorId: account.userId, action: 'STAFF_LOGIN', entityId: account.userId }, meta, now);
    return this.signIn(account, now);
  }

  refresh(refreshToken: string): Promise<TokenPair> {
    return this.tokens.rotate(refreshToken, 'STAFF');
  }

  logout(refreshToken: string): Promise<void> {
    return this.tokens.revoke(refreshToken, 'STAFF');
  }

  async profile(userId: string): Promise<StaffProfile> {
    const account = await this.credentials.findByUserId(userId);
    if (!account) throw new ApiError('UNAUTHENTICATED', HttpStatus.UNAUTHORIZED);
    return toProfile(account);
  }

  private async signIn(account: StaffAccount, now: Date): Promise<StaffLoginResult> {
    await this.users.recordLogin(account.userId, now);
    const user: AuthUser = { id: account.userId, role: account.role, status: account.status, kvkkConsentAt: null };
    const tokens = await this.tokens.issue(user, null, 'STAFF');
    return { ...tokens, staff: toProfile(account) };
  }

  private async enrollableAccount(token: string): Promise<StaffAccount> {
    const account = token ? await this.credentials.findByEnrollTokenHash(sha256Hex(token)) : null;
    const now = this.clock.now();
    if (
      !account?.enrollExpiresAt ||
      account.enrollExpiresAt.getTime() <= now.getTime() ||
      account.status !== 'ACTIVE' ||
      !isStaffRole(account.role)
    ) {
      throw new ApiError('STAFF_ENROLL_INVALID', HttpStatus.BAD_REQUEST);
    }
    return account;
  }

  private async mfaSubject(mfaToken: string): Promise<string> {
    try {
      const claims = await this.mfaJwt.verifyAsync<{ sub?: unknown; typ?: unknown }>(mfaToken);
      if (claims.typ !== MFA_TOKEN_TYPE || typeof claims.sub !== 'string') throw new Error('wrong token type');
      return claims.sub;
    } catch {
      throw new ApiError('STAFF_MFA_EXPIRED', HttpStatus.UNAUTHORIZED);
    }
  }

  private isLocked(account: StaffAccount, now: Date): boolean {
    return account.lockedUntil !== null && account.lockedUntil.getTime() > now.getTime();
  }

  /** A correct password or code for a suspended or demoted account: say so, it reveals nothing new. */
  private assertActive(account: StaffAccount): void {
    if (account.status !== 'ACTIVE' || !isStaffRole(account.role)) {
      throw new ApiError('ACCOUNT_DISABLED', HttpStatus.FORBIDDEN);
    }
  }

  private async failAttempt(account: StaffAccount, reason: FailureReason, meta: RequestMeta, now: Date): Promise<never> {
    const lockUntil = new Date(now.getTime() + this.config.lockMinutes * 60 * 1000);
    const { locked } = await this.credentials.registerFailure(account.userId, this.config.maxFailedAttempts, lockUntil);
    if (locked) {
      this.logger.warn(`Staff account locked after repeated failures user=${account.userId}`);
      await this.record(
        { actorId: null, action: 'STAFF_LOCKED', entityId: account.userId, diff: { until: lockUntil.toISOString() } },
        meta,
        now,
      );
    }
    return this.reject(account, reason, meta, now);
  }

  /** One generic answer for every failure so callers cannot tell a wrong e-mail from a wrong code. */
  private async reject(
    account: StaffAccount | null,
    reason: FailureReason,
    meta: RequestMeta,
    now: Date,
  ): Promise<never> {
    await this.record(
      { actorId: null, action: 'STAFF_LOGIN_FAILED', entityId: account?.userId ?? null, diff: { reason } },
      meta,
      now,
    );
    throw new ApiError('STAFF_LOGIN_FAILED', HttpStatus.UNAUTHORIZED);
  }

  private record(
    entry: Omit<AuditEntry, 'entity' | 'ip' | 'userAgent'>,
    meta: Partial<RequestMeta>,
    now: Date,
  ): Promise<void> {
    return this.audit.append({ ...entry, entity: ENTITY, ip: meta.ip ?? null, userAgent: meta.userAgent ?? null }, now);
  }

  private dummyHash(): Promise<string> {
    this.dummy ??= dummyHash(this.hasher);
    return this.dummy;
  }
}

function toProfile(account: StaffAccount): StaffProfile {
  return { id: account.userId, email: account.email, fullName: account.fullName, role: account.role };
}

import { HttpStatus, Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import type { Role } from '../auth/auth.types';
import { TokenService } from '../auth/token.service';
import { assertUnitAccess } from '../authz/unit-scope';
import { Principal, STAFF_ROLES } from '../authz/principal';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PasswordHasher } from './password-hasher';
import { StaffAuthService } from './staff-auth.service';
import { base32Encode } from './totp';

export interface RequestMeta {
  ip: string | null;
  userAgent: string | null;
}

/** Who may grant which role. Only SUPER_ADMIN creates or edits admins. */
function assignable(actor: Role): readonly Role[] {
  if (actor === 'SUPER_ADMIN') return STAFF_ROLES;
  if (actor === 'ADMIN') return ['STAFF', 'UNIT_MANAGER', 'CONTENT_EDITOR', 'LIBRARY_STAFF'];
  return [];
}

/** 16 random base32 characters in groups: ≥ 80 bits, passes the password policy. */
function temporaryPassword(): string {
  const raw = base32Encode(randomBytes(10)).toLowerCase();
  return raw.match(/.{1,4}/g)!.join('-');
}

/** Roles that belong to a unit's team (the others work across units). */
const UNIT_TEAM_ROLES: readonly Role[] = ['STAFF', 'UNIT_MANAGER', 'LIBRARY_STAFF'];

const STAFF_SELECT = {
  id: true,
  fullName: true,
  role: true,
  status: true,
  staffUnits: { select: { unitId: true } },
  staffCredential: { select: { email: true, totpEnabledAt: true, lastLoginAt: true, lockedUntil: true, mustChangePassword: true } },
} as const;

type StaffRow = Prisma.UserGetPayload<{ select: typeof STAFF_SELECT }>;

/**
 * Panel user & role management (CLAUDE.md §8.1). Every change is audited and, where it affects
 * access (role, status, password, 2FA), all of that person's panel sessions are revoked.
 */
@Injectable()
export class StaffAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly staffAuth: StaffAuthService,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  async list(unitId?: string) {
    const rows = await this.prisma.user.findMany({
      where: { staffCredential: { isNot: null }, ...(unitId ? { staffUnits: { some: { unitId } } } : {}) },
      select: STAFF_SELECT,
      orderBy: { fullName: 'asc' },
    });
    return rows.map((r) => this.view(r));
  }

  /**
   * A unit manager's view of their own unit's team (K-122): names, roles and status of the people who work in
   * that unit — nothing about sign-in (e-mail, 2FA, lock) and nothing about their other units. Only unit-scoped
   * roles are listed; panel administrators and content editors are not "the unit's staff". Another unit: 404.
   */
  async unitTeam(actor: Principal, unitId: string): Promise<{ id: string; fullName: string | null; role: Role; status: string }[]> {
    assertUnitAccess(actor, unitId);
    const rows = await this.prisma.user.findMany({
      where: { status: { in: ['ACTIVE', 'SUSPENDED'] }, role: { in: [...UNIT_TEAM_ROLES] }, staffUnits: { some: { unitId } }, staffCredential: { isNot: null } },
      select: { id: true, fullName: true, role: true, status: true },
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
    });
    return rows;
  }

  /** One panel account (ADMIN may also read admins; changing them is refused elsewhere). */
  async one(userId: string) {
    return this.view(await this.mustStaff(userId));
  }

  async create(actor: Principal, input: { email: string; fullName: string; role: Role; unitIds: string[] }, meta: RequestMeta) {
    this.assertCanGrant(actor, input.role);
    await this.assertUnitsExist(input.unitIds);
    const password = temporaryPassword();
    const { userId } = await this.staffAuth.createStaff({ ...input, password });
    await this.prisma.staffCredential.update({ where: { userId }, data: { mustChangePassword: true } });
    await this.audit.record({ actorId: actor.userId, action: 'STAFF_CREATED', entity: 'user', entityId: userId, diff: { role: input.role, unitIds: input.unitIds }, ...meta });
    return { ...(await this.get(userId)), temporaryPassword: password };
  }

  async update(
    actor: Principal,
    userId: string,
    input: { fullName?: string; role?: Role; unitIds?: string[]; status?: 'ACTIVE' | 'SUSPENDED' },
    meta: RequestMeta,
  ) {
    const target = await this.mustStaff(userId);
    this.assertCanManage(actor, target.role);
    if (userId === actor.userId && (input.role !== undefined || input.status !== undefined)) {
      throw new ApiError('SELF_CHANGE_NOT_ALLOWED', HttpStatus.FORBIDDEN);
    }
    if (input.role) this.assertCanGrant(actor, input.role);
    if (input.unitIds) await this.assertUnitsExist(input.unitIds);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          ...(input.fullName ? { fullName: input.fullName.trim() } : {}),
          ...(input.role ? { role: input.role } : {}),
          ...(input.status ? { status: input.status } : {}),
        },
      });
      if (input.unitIds) {
        await tx.staffMember.deleteMany({ where: { userId, unitId: { notIn: input.unitIds } } });
        await tx.staffMember.createMany({ data: input.unitIds.map((unitId) => ({ userId, unitId })), skipDuplicates: true });
      }
    });
    const accessChanged = (input.role && input.role !== target.role) || input.status === 'SUSPENDED';
    if (accessChanged) await this.tokens.revokeAllForUser(userId, 'STAFF');
    await this.audit.record({
      actorId: actor.userId,
      action: 'STAFF_UPDATED',
      entity: 'user',
      entityId: userId,
      diff: { before: { role: target.role, status: target.status, unitIds: target.staffUnits.map((u) => u.unitId) }, after: input },
      ...meta,
    });
    return this.get(userId);
  }

  /** New temporary password; the person must change it; all their panel sessions end. */
  async resetPassword(actor: Principal, userId: string, meta: RequestMeta) {
    const target = await this.mustStaff(userId);
    this.assertCanManage(actor, target.role);
    const password = temporaryPassword();
    await this.prisma.staffCredential.update({
      where: { userId },
      data: { passwordHash: await this.hasher.hash(password), passwordChangedAt: this.clock.now(), mustChangePassword: true, failedAttempts: 0, lockedUntil: null },
    });
    await this.tokens.revokeAllForUser(userId, 'STAFF');
    await this.audit.record({ actorId: actor.userId, action: 'STAFF_PASSWORD_RESET', entity: 'user', entityId: userId, ...meta });
    return { temporaryPassword: password };
  }

  /** Lost phone: 2FA must be set up again at next login. */
  async resetTwoFactor(actor: Principal, userId: string, meta: RequestMeta) {
    const target = await this.mustStaff(userId);
    this.assertCanManage(actor, target.role);
    await this.prisma.$transaction([
      this.prisma.staffCredential.update({
        where: { userId },
        data: { totpSecretEnc: null, totpEnabledAt: null, totpLastStep: null, passwordChangedAt: this.clock.now() },
      }),
      this.prisma.staffRecoveryCode.deleteMany({ where: { credential: { userId } } }),
    ]);
    await this.tokens.revokeAllForUser(userId, 'STAFF');
    await this.audit.record({ actorId: actor.userId, action: 'STAFF_2FA_RESET', entity: 'user', entityId: userId, ...meta });
    return this.get(userId);
  }

  async unlock(actor: Principal, userId: string, meta: RequestMeta) {
    const target = await this.mustStaff(userId);
    this.assertCanManage(actor, target.role);
    await this.prisma.staffCredential.update({ where: { userId }, data: { failedAttempts: 0, lockedUntil: null } });
    await this.audit.record({ actorId: actor.userId, action: 'STAFF_UNLOCKED', entity: 'user', entityId: userId, ...meta });
    return this.get(userId);
  }

  /** Audit trail viewer (CLAUDE.md §8.1 "denetim kayıtları"), newest first, keyset pagination. */
  async auditLogs(q: { actorId?: string; entity?: string; entityId?: string; action?: string; from?: string; to?: string; before?: string; limit?: number }) {
    const take = Math.min(q.limit ?? 50, 200);
    const rows = await this.prisma.auditLog.findMany({
      where: {
        ...(q.actorId ? { actorId: q.actorId } : {}),
        ...(q.entity ? { entity: q.entity } : {}),
        ...(q.entityId ? { entityId: q.entityId } : {}),
        ...(q.action ? { action: q.action } : {}),
        ...(q.from || q.to ? { createdAt: { ...(q.from ? { gte: new Date(q.from) } : {}), ...(q.to ? { lt: new Date(q.to) } : {}) } } : {}),
        ...(q.before ? { id: { lt: q.before } } : {}),
      },
      orderBy: { id: 'desc' },
      take,
    });
    return { items: rows, nextBefore: rows.length === take ? rows[rows.length - 1].id : null };
  }

  private async get(userId: string) {
    return this.view(await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: STAFF_SELECT }));
  }

  private async mustStaff(userId: string): Promise<StaffRow> {
    const u = await this.prisma.user.findFirst({ where: { id: userId, staffCredential: { isNot: null } }, select: STAFF_SELECT });
    if (!u) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return u;
  }

  private assertCanGrant(actor: Principal, role: Role): void {
    if (!assignable(actor.role).includes(role)) throw new ApiError('ROLE_NOT_ALLOWED', HttpStatus.FORBIDDEN, { role });
  }

  /** ADMIN may not touch ADMIN/SUPER_ADMIN accounts. */
  private assertCanManage(actor: Principal, targetRole: Role): void {
    if (!assignable(actor.role).includes(targetRole)) throw new ApiError('ROLE_NOT_ALLOWED', HttpStatus.FORBIDDEN, { role: targetRole });
  }

  private async assertUnitsExist(unitIds: string[]): Promise<void> {
    if (!unitIds.length) return;
    const n = await this.prisma.unit.count({ where: { id: { in: unitIds } } });
    if (n !== new Set(unitIds).size) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND, { unitIds });
  }

  private view(u: StaffRow) {
    const c = u.staffCredential;
    return {
      id: u.id,
      email: c?.email ?? null,
      fullName: u.fullName,
      role: u.role,
      status: u.status,
      unitIds: u.staffUnits.map((s) => s.unitId),
      totpEnabled: !!c?.totpEnabledAt,
      mustChangePassword: c?.mustChangePassword ?? false,
      locked: !!c?.lockedUntil && c.lockedUntil > this.clock.now(),
      lastLoginAt: c?.lastLoginAt?.toISOString() ?? null,
    };
  }
}

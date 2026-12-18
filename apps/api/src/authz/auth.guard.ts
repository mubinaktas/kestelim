import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import type { AccessTokenClaims } from '../auth/auth.types';
import { ApiError } from '../common/api-error';
import { AUTH_REQUIREMENT, AuthRequirement, RequestWithPrincipal } from './auth.decorators';
import { canAccessUnit, Principal, STAFF_ROLES } from './principal';
import { PrincipalRepository } from './principal.repository';

/**
 * Verifies the bearer access token, reloads the user's *current* role/status/units from the DB
 * (a demoted or deleted account loses access immediately, not after token expiry) and enforces
 * audience, roles and unit scope (CLAUDE.md §2). Opt-in per route via CitizenAuth/StaffAuth.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly principals: PrincipalRepository,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const requirement = this.reflector.getAllAndOverride<AuthRequirement | undefined>(AUTH_REQUIREMENT, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!requirement) return true;

    const req = ctx.switchToHttp().getRequest<Request & RequestWithPrincipal>();
    const claims = await this.verify(req.header('authorization'));
    const audience = claims.typ ?? 'citizen';
    if (audience !== requirement.audience) throw unauthenticated();

    const record = await this.principals.load(claims.sub);
    if (!record || record.status !== 'ACTIVE') throw unauthenticated();
    if (audience === 'staff') {
      if (!STAFF_ROLES.includes(record.role)) throw unauthenticated();
      // A password change, admin reset or 2FA reset kills access tokens at once, not after 15 min (K-170).
      // iat has 1 s resolution: a token from the same second as the change still passes (≤1 s window).
      if (record.sessionsValidFrom && (claims.iat ?? 0) < Math.floor(record.sessionsValidFrom.getTime() / 1000)) {
        throw unauthenticated();
      }
      if (record.mustChangePassword && !requirement.allowPendingPasswordChange) {
        throw new ApiError('PASSWORD_CHANGE_REQUIRED', HttpStatus.FORBIDDEN);
      }
    }

    const principal: Principal = {
      userId: record.id,
      role: record.role,
      audience,
      deviceId: claims.did ?? null,
      unitIds: record.unitIds,
    };

    if (requirement.roles.length > 0 && !requirement.roles.includes(principal.role)) throw forbidden();
    if (requirement.unitParam) {
      const unitId = req.params?.[requirement.unitParam];
      if (typeof unitId !== 'string' || !canAccessUnit(principal, unitId)) throw forbidden();
    }

    req.principal = principal;
    return true;
  }

  private async verify(header: string | undefined): Promise<AccessTokenClaims> {
    const match = /^Bearer ([A-Za-z0-9\-_.]+)$/.exec(header ?? '');
    if (!match) throw unauthenticated();
    try {
      return await this.jwt.verifyAsync<AccessTokenClaims>(match[1]);
    } catch {
      throw unauthenticated();
    }
  }
}

function unauthenticated(): ApiError {
  return new ApiError('UNAUTHENTICATED', HttpStatus.UNAUTHORIZED);
}

function forbidden(): ApiError {
  return new ApiError('FORBIDDEN', HttpStatus.FORBIDDEN);
}

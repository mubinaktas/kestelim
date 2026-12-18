import { applyDecorators, createParamDecorator, ExecutionContext, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';
import type { Role } from '../auth/auth.types';
import { AuthGuard } from './auth.guard';
import type { Principal, TokenAudience } from './principal';

export const AUTH_REQUIREMENT = 'kestelim:auth';

export interface AuthRequirement {
  audience: TokenAudience;
  /** Allowed roles; empty = any role of the audience. */
  roles: readonly Role[];
  /** Route param holding a unit id that must be inside the caller's unit scope. */
  unitParam?: string;
  /**
   * Staff routes still reachable while an admin-issued temporary password is pending (K-170):
   * only "who am I" and "change my password".
   */
  allowPendingPasswordChange?: boolean;
}

export type RequestWithPrincipal = { principal?: Principal } & Record<string, unknown>;

function auth(requirement: AuthRequirement) {
  return applyDecorators(
    SetMetadata(AUTH_REQUIREMENT, requirement),
    UseGuards(AuthGuard),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'UNAUTHENTICATED' }),
    ApiForbiddenResponse({ description: 'FORBIDDEN' }),
  );
}

/** Mobile app endpoints: a citizen access token (from SMS OTP login). */
export function CitizenAuth() {
  return auth({ audience: 'citizen', roles: [] });
}

/**
 * Panel endpoints (/admin/*): a staff access token (password + TOTP login) with one of `roles`.
 * Add `{ unitParam: 'unitId' }` to also enforce the unit scope on a route param.
 */
export function StaffAuth(roles: readonly Role[] = [], opts: { unitParam?: string; allowPendingPasswordChange?: boolean } = {}) {
  return auth({ audience: 'staff', roles, unitParam: opts.unitParam, allowPendingPasswordChange: opts.allowPendingPasswordChange });
}

/** The authenticated caller (set by AuthGuard). */
export const CurrentPrincipal = createParamDecorator((_data: unknown, ctx: ExecutionContext): Principal => {
  const req = ctx.switchToHttp().getRequest<RequestWithPrincipal>();
  if (!req.principal) throw new Error('CurrentPrincipal used on a route without CitizenAuth/StaffAuth');
  return req.principal;
});

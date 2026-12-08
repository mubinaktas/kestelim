import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { UserRepository } from '../auth/auth.repositories';
import { isStaffRole, StaffRole } from '../auth/auth.types';
import { TokenService } from '../auth/token.service';
import { ApiError } from '../common/api-error';

export interface StaffPrincipal {
  id: string;
  role: StaffRole;
}

type StaffRequest = Request & { staff?: StaffPrincipal };

const STAFF_ROLES_KEY = 'kestelim:staffRoles';

/**
 * Limits a staff endpoint to the given roles. SUPER_ADMIN (the developer) passes every check.
 * Without it, any active staff member may call the endpoint.
 */
export const StaffRoles = (...roles: StaffRole[]) => SetMetadata(STAFF_ROLES_KEY, roles);

/**
 * Staff panel access (CLAUDE.md §2, §8.2): a valid access token from the staff door (scope
 * `staff`), an active account and a staff role read from the database on every request, so a
 * suspension or demotion takes effect at once rather than when the token expires.
 */
@Injectable()
export class StaffGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
    private readonly users: UserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<StaffRequest>();
    const match = /^Bearer ([\w.-]+)$/.exec(req.headers.authorization ?? '');
    if (!match) throw new ApiError('UNAUTHENTICATED', HttpStatus.UNAUTHORIZED);

    const claims = await this.tokens.verifyAccessToken(match[1]);
    // A citizen session is not a staff session, even for a person who has both.
    if (claims.scp !== 'staff') throw new ApiError('UNAUTHENTICATED', HttpStatus.UNAUTHORIZED);

    const user = await this.users.findById(claims.sub);
    if (!user || user.status !== 'ACTIVE' || !isStaffRole(user.role)) {
      throw new ApiError('UNAUTHENTICATED', HttpStatus.UNAUTHORIZED);
    }

    const allowed = this.reflector.getAllAndOverride<StaffRole[] | undefined>(STAFF_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (allowed && user.role !== 'SUPER_ADMIN' && !allowed.includes(user.role)) {
      throw new ApiError('FORBIDDEN', HttpStatus.FORBIDDEN);
    }

    req.staff = { id: user.id, role: user.role };
    return true;
  }
}

/** The signed-in staff member; only valid behind StaffGuard. */
export const CurrentStaff = createParamDecorator((_data: unknown, ctx: ExecutionContext): StaffPrincipal => {
  const staff = ctx.switchToHttp().getRequest<StaffRequest>().staff;
  if (!staff) throw new Error('CurrentStaff used without StaffGuard');
  return staff;
});

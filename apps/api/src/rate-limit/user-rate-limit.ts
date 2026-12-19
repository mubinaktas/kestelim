import {
  applyDecorators,
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  NestInterceptor,
  Optional,
  SetMetadata,
  UseInterceptors,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiTooManyRequestsResponse } from '@nestjs/swagger';
import type { Response } from 'express';
import type { Observable } from 'rxjs';
import type { RequestWithPrincipal } from '../authz/auth.decorators';
import { ApiError } from '../common/api-error';
import { RateLimiter } from './rate-limiter';

export const USER_RATE_LIMIT = 'kestelim:user-rate-limit';

export interface UserRateLimitRule {
  /** Counter name, e.g. "complaint-comment". */
  scope: string;
  limit: number;
  windowMs: number;
}

/**
 * Per-account limit on a signed-in route (docs/KARARLAR.md K-171). Keyed on the user id, never the IP:
 * Turkish mobile operators put thousands of citizens behind one CGNAT address (K-125). Runs as an
 * interceptor, so after AuthGuard has attached the principal; the counter is the shared RateLimiter
 * (Redis across replicas, in-process window when Redis is down).
 *
 * Use it on writes that are cheap for a citizen and costly for the municipality (staff inbox noise,
 * push fan-out rows, heavy exports). Business limits (complaints per day, open lost & found posts)
 * stay in their services where they belong.
 */
export function UserRateLimit(rule: UserRateLimitRule) {
  return applyDecorators(
    SetMetadata(USER_RATE_LIMIT, rule),
    UseInterceptors(UserRateLimitInterceptor),
    ApiTooManyRequestsResponse({ description: 'RATE_LIMITED (Retry-After header, details.retryAfterSeconds)' }),
  );
}

@Injectable()
export class UserRateLimitInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    // Always present in the real app (RateLimitModule is global); small test apps may run without it.
    @Optional() private readonly limiter?: RateLimiter,
  ) {}

  async intercept(ctx: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const rule = this.reflector.get<UserRateLimitRule | undefined>(USER_RATE_LIMIT, ctx.getHandler());
    if (!rule || !this.limiter) return next.handle();
    const principal = ctx.switchToHttp().getRequest<RequestWithPrincipal>().principal;
    if (!principal) throw new Error('UserRateLimit used on a route without CitizenAuth/StaffAuth');

    const decision = await this.limiter.hit(`user:${rule.scope}`, principal.userId, rule.limit, rule.windowMs);
    if (!decision.allowed) {
      const retryAfterSeconds = Math.max(1, Math.ceil(decision.resetMs / 1000));
      ctx.switchToHttp().getResponse<Response>().setHeader('Retry-After', String(retryAfterSeconds));
      throw new ApiError('RATE_LIMITED', HttpStatus.TOO_MANY_REQUESTS, { retryAfterSeconds });
    }
    return next.handle();
  }
}

const HOUR_MS = 60 * 60 * 1000;

/** The per-account limits in one place (K-171), so the HTTP policy audit and the docs read the same numbers. */
export const USER_LIMITS = {
  /** "Ek bilgi ekle" on a complaint: each one lands in a staff inbox. */
  complaintComment: { scope: 'complaint-comment', limit: 20, windowMs: HOUR_MS },
  /** KVKK "Verilerimi indir": the heaviest read (every table of the account). */
  dataExport: { scope: 'kvkk-export', limit: 5, windowMs: HOUR_MS },
  /** Push token registration: the app calls it on start and on token refresh; a loop would grow push fan-out rows. */
  deviceRegistration: { scope: 'device-register', limit: 30, windowMs: HOUR_MS },
} as const satisfies Record<string, UserRateLimitRule>;

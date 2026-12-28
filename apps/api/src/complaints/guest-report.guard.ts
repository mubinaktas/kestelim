import { CanActivate, ExecutionContext, HttpStatus, Injectable, Optional } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ApiError } from '../common/api-error';
import { RateLimiter } from '../rate-limit/rate-limiter';

/** The app sends at most 17 MB of photos and films (Report.MAX_BYTES); the rest is the form itself. */
export const GUEST_MAX_BYTES = 20 * 1024 * 1024;
/** Generous: mobile operators put many citizens behind one address (K-125). The limit per telephone is in the service. */
export const GUEST_PER_ADDRESS = { scope: 'guest-report-ip', limit: 40, windowMs: 3_600_000 };

/** Runs before the files are read into memory: an anonymous sender is stopped at the door (K-279). */
@Injectable()
export class GuestReportGuard implements CanActivate {
  constructor(@Optional() private readonly limiter?: RateLimiter) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request>();
    const length = Number(req.headers['content-length']);
    // Without a length nothing says how much would be read.
    if (!Number.isFinite(length)) throw new ApiError('VALIDATION_FAILED', HttpStatus.LENGTH_REQUIRED, { fields: ['content-length'] });
    if (length > GUEST_MAX_BYTES) throw new ApiError('MEDIA_TOO_LARGE', HttpStatus.PAYLOAD_TOO_LARGE);
    const hit = await this.limiter?.hit(GUEST_PER_ADDRESS.scope, req.ip ?? '-', GUEST_PER_ADDRESS.limit, GUEST_PER_ADDRESS.windowMs);
    if (hit && !hit.allowed) {
      const retryAfterSeconds = Math.max(1, Math.ceil(hit.resetMs / 1000));
      ctx.switchToHttp().getResponse<Response>().setHeader('Retry-After', String(retryAfterSeconds));
      throw new ApiError('RATE_LIMITED', HttpStatus.TOO_MANY_REQUESTS, { retryAfterSeconds });
    }
    return true;
  }
}

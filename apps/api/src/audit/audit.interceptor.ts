import { CallHandler, ExecutionContext, Injectable, NestInterceptor, SetMetadata, UseInterceptors, applyDecorators } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Observable, mergeMap } from 'rxjs';
import type { RequestWithPrincipal } from '../authz/auth.decorators';
import { AuditService } from './audit.service';

const AUDIT_META = 'kestelim:audit';

export interface AuditOptions {
  action: string;
  entity: string;
  /** Route param with the entity id; otherwise the response's `id` field is used. */
  idParam?: string;
  /** Store the (redacted) request body as the diff. Default true. */
  includeBody?: boolean;
}

/**
 * Marks a mutating endpoint as audited: after the handler succeeds, one audit_logs row is
 * written with the actor, ip, user agent and redacted request body. Put it on every /admin/*
 * write endpoint.
 */
export function Audit(options: AuditOptions) {
  return applyDecorators(SetMetadata(AUDIT_META, options), UseInterceptors(AuditInterceptor));
}

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly audit: AuditService,
  ) {}

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const options = this.reflector.get<AuditOptions | undefined>(AUDIT_META, ctx.getHandler());
    if (!options) return next.handle();
    const req = ctx.switchToHttp().getRequest<Request & RequestWithPrincipal>();

    return next.handle().pipe(
      mergeMap(async (result: unknown) => {
        const fromParam = options.idParam ? req.params?.[options.idParam] : undefined;
        const fromResult =
          result && typeof result === 'object' && 'id' in result && typeof result.id === 'string' ? result.id : undefined;
        await this.audit.recordSafe({
          actorId: req.principal?.userId ?? null,
          action: options.action,
          entity: options.entity,
          entityId: (typeof fromParam === 'string' ? fromParam : undefined) ?? fromResult ?? null,
          diff: options.includeBody === false ? undefined : { body: req.body as unknown },
          ip: req.ip ?? null,
          userAgent: req.header('user-agent') ?? null,
        });
        return result;
      }),
    );
  }
}

import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NextFunction, Request, Response } from 'express';
import type { RequestWithPrincipal } from '../authz/auth.decorators';
import { REQUEST_ID_HEADER } from '../common/request-id.middleware';
import type { Env } from '../config/env';
import { MetricsService } from './metrics.service';

/** Route template of the matched handler; unmatched requests share one label (no raw URLs). */
export function routeLabel(req: Request): string {
  const route = (req.route as { path?: unknown } | undefined)?.path;
  return typeof route === 'string' ? `${req.baseUrl ?? ''}${route}` : 'unmatched';
}

/**
 * Per-request metrics and one structured access-log line (K-102). The line carries the route
 * template, never the query string or body, so no personal data reaches the logs this way.
 */
@Injectable()
export class HttpTelemetryMiddleware implements NestMiddleware {
  private readonly logger = new Logger('Http');
  private readonly accessLog: boolean;

  constructor(
    private readonly metrics: MetricsService,
    config: ConfigService<Env, true>,
  ) {
    const flag = config.get('ACCESS_LOG', { infer: true });
    this.accessLog = flag === undefined ? config.get('NODE_ENV', { infer: true }) !== 'test' : flag === 'true' || flag === '1';
  }

  use(req: Request, res: Response, next: NextFunction): void {
    const started = process.hrtime.bigint();
    res.on('finish', () => {
      const seconds = Number(process.hrtime.bigint() - started) / 1e9;
      const route = routeLabel(req);
      if (route === '/metrics') return;
      this.metrics.observeRequest(req.method, route, res.statusCode, seconds);
      if (this.accessLog) {
        const length = Number(res.getHeader('content-length'));
        const line = {
          msg: 'request',
          method: req.method,
          route,
          status: res.statusCode,
          ms: Math.round(seconds * 1000),
          requestId: res.getHeader(REQUEST_ID_HEADER),
          // Who, without saying who (K-112): audience only, never the user id.
          actor: (req as Request & RequestWithPrincipal).principal?.audience ?? 'anonymous',
          ...(Number.isFinite(length) ? { bytes: length } : {}),
        };
        if (res.statusCode >= 500) this.logger.warn(line);
        else this.logger.log(line);
      }
    });
    next();
  }
}

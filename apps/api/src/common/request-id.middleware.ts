import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

export const REQUEST_ID_HEADER = 'x-request-id';
const SAFE_ID = /^[A-Za-z0-9-]{8,64}$/;

/** Propagates a caller-supplied request id (if well-formed) or creates one. */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    ensureRequestId(req, res);
    next();
  }
}

/** Sets X-Request-Id once (also used by handlers that run before Nest middleware, e.g. body parsing). */
export function ensureRequestId(req: Request, res: Response): string {
  const existing = res.getHeader(REQUEST_ID_HEADER);
  if (typeof existing === 'string' && existing) return existing;
  const incoming = req.header(REQUEST_ID_HEADER);
  const id = incoming && SAFE_ID.test(incoming) ? incoming : randomUUID();
  res.setHeader(REQUEST_ID_HEADER, id);
  return id;
}

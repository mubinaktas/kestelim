import { INestApplication, RequestMethod, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { ERROR_MESSAGES_TR } from './common/messages.tr';
import { RejectNulBytePipe } from './common/nul-byte.pipe';
import { ensureRequestId } from './common/request-id.middleware';
import { ErrorReporter } from './observability/error-reporter';

export const API_PREFIX = 'api/v1';

/**
 * Request body ceilings (K-101). The largest JSON bodies are bulk panel writes (dozens of
 * library desks, weekly slot templates): well under 100 kB. Photos are multipart and have
 * their own per-file limit (multer, 8 MB). Forms are not used by the API, so urlencoded is tiny.
 */
export const JSON_BODY_LIMIT = '100kb';
export const FORM_BODY_LIMIT = '10kb';

/** Default for every response that does not set its own: personal data must not sit in a shared cache. */
export const DEFAULT_CACHE_CONTROL = 'no-store';

export interface ConfigureAppOptions {
  /** Exact origins allowed to call the API from a browser (the admin panel). Empty = none. */
  corsOrigins?: string[];
  /** Swagger UI needs scripts and styles; only outside production (main.ts). */
  swaggerUi?: boolean;
}

/** Shared HTTP setup for main.ts, e2e tests and the OpenAPI export script. */
export function configureApp(app: INestApplication, opts: ConfigureAppOptions = {}): void {
  app.use(
    helmet({
      // A JSON API never needs to load anything; Swagger UI (dev only) keeps helmet's default policy.
      contentSecurityPolicy: opts.swaggerUi
        ? undefined
        : { useDefaults: false, directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"] } },
      strictTransportSecurity: { maxAge: 31_536_000, includeSubDomains: true },
      referrerPolicy: { policy: 'no-referrer' },
    }),
  );
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', DEFAULT_CACHE_CONTROL);
    next();
  });
  app.enableCors({
    origin: corsOriginCheck(opts.corsOrigins ?? []),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Idempotency-Key', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
    maxAge: 600,
  });

  // Registered before Nest's own parsers, which then skip json/urlencoded (K-101).
  const express = app as unknown as NestExpressApplication;
  express.useBodyParser('json', { limit: JSON_BODY_LIMIT });
  express.useBodyParser('urlencoded', { limit: FORM_BODY_LIMIT, extended: false });
  app.use(bodyParserErrors);

  app.setGlobalPrefix(API_PREFIX, {
    exclude: [
      { path: 'health', method: RequestMethod.GET },
      { path: 'health/ready', method: RequestMethod.GET },
      { path: 'metrics', method: RequestMethod.GET },
    ],
  });
  // NUL first: it must reach neither validation nor the database (K-123).
  app.useGlobalPipes(new RejectNulBytePipe(), new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new HttpExceptionFilter(errorReporterOf(app)));
}

/** The app's ErrorReporter when ObservabilityModule is loaded (small test apps run without it). */
function errorReporterOf(app: INestApplication): ErrorReporter | undefined {
  try {
    return app.get(ErrorReporter, { strict: false });
  } catch {
    return undefined;
  }
}

/**
 * Exact-match origin check: no wildcards, no prefixes, no reflecting whatever the browser sends.
 * A disallowed origin gets no CORS headers (the browser blocks it); the request itself is not
 * an error, so same-origin and non-browser clients (the mobile app) are unaffected.
 */
export function corsOriginCheck(allowed: readonly string[]) {
  const set = new Set(allowed);
  return (origin: string | undefined, cb: (err: Error | null, allow?: boolean) => void): void => {
    cb(null, origin !== undefined && set.has(origin));
  };
}

/**
 * Body-parser errors happen before Nest's exception filter can see them; without this they
 * would leave as Express HTML pages. Same { code, message, requestId } shape as every error.
 */
function bodyParserErrors(err: unknown, req: Request, res: Response, next: NextFunction): void {
  const type = (err as { type?: string } | null)?.type;
  const known = typeof type === 'string' && (type.startsWith('entity.') || type === 'charset.unsupported' || type === 'encoding.unsupported');
  if (!known) {
    next(err);
    return;
  }
  const requestId = ensureRequestId(req, res);
  if (type === 'entity.too.large') {
    res.status(413).json({ code: 'PAYLOAD_TOO_LARGE', message: ERROR_MESSAGES_TR.PAYLOAD_TOO_LARGE, requestId });
    return;
  }
  const status = type === 'charset.unsupported' || type === 'encoding.unsupported' ? 415 : 400;
  res.status(status).json({ code: 'VALIDATION_FAILED', message: ERROR_MESSAGES_TR.VALIDATION_FAILED, requestId });
}

export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('KESTELİM API')
    .setDescription('Kestel hemşehri uygulaması — vatandaş ve yönetim paneli API’si')
    .setVersion('v1')
    .addBearerAuth()
    .build();
  return SwaggerModule.createDocument(app, config);
}

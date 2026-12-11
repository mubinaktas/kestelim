import { Logger } from '@nestjs/common';
import { redactText } from '../common/redact';

export interface ErrorContext {
  requestId?: string;
  method?: string;
  route?: string;
}

/**
 * Seam for an error tracker (Sentry, CLAUDE.md §11, K-102). Only unexpected (5xx) errors are
 * reported, with the route template and request id — never bodies, tokens or phone numbers.
 */
export abstract class ErrorReporter {
  abstract capture(err: unknown, ctx: ErrorContext): void;
}

export class NoopErrorReporter extends ErrorReporter {
  capture(): void {
    // Errors are still logged by the exception filter.
  }
}

interface SentryLike {
  init(opts: { dsn: string; environment?: string; release?: string; sendDefaultPii: boolean }): void;
  captureException(err: unknown, hint: { tags: Record<string, string>; extra: Record<string, unknown> }): void;
}

export class SentryErrorReporter extends ErrorReporter {
  constructor(private readonly sentry: SentryLike) {
    super();
  }

  capture(err: unknown, ctx: ErrorContext): void {
    const safe = err instanceof Error ? Object.assign(new Error(redactText(err.message)), { name: err.name, stack: err.stack && redactText(err.stack) }) : redactText(String(err));
    this.sentry.captureException(safe, {
      tags: { route: ctx.route ?? 'unknown', method: ctx.method ?? 'unknown' },
      extra: { requestId: ctx.requestId },
    });
  }
}

/**
 * No DSN → no-op. With a DSN the SDK is loaded lazily: it is not a dependency until the
 * municipality's Sentry (or a self-hosted, KVKK-compatible equivalent) exists. If the DSN is
 * set but the SDK is missing, startup logs a warning and errors are only logged.
 */
export function createErrorReporter(
  dsn: string | undefined,
  environment: string,
  load: () => unknown = () => require('@sentry/node') as unknown, // eslint-disable-line @typescript-eslint/no-require-imports
): ErrorReporter {
  if (!dsn) return new NoopErrorReporter();
  let sdk: SentryLike;
  try {
    sdk = load() as SentryLike;
  } catch {
    new Logger('ErrorReporter').warn('SENTRY_DSN is set but @sentry/node is not installed; errors are only logged');
    return new NoopErrorReporter();
  }
  sdk.init({ dsn, environment, release: process.env.APP_VERSION, sendDefaultPii: false });
  return new SentryErrorReporter(sdk);
}

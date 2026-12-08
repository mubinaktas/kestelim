import { ConsoleLogger } from '@nestjs/common';
import { redactText, redactValue } from './redact';

/** Application logger that masks phone numbers and secrets in every message (CLAUDE.md §10.2). */
export class RedactingLogger extends ConsoleLogger {
  override log(message: unknown, ...rest: unknown[]): void {
    super.log(scrub(message), ...rest.map(scrub));
  }
  override error(message: unknown, ...rest: unknown[]): void {
    super.error(scrub(message), ...rest.map(scrub));
  }
  override warn(message: unknown, ...rest: unknown[]): void {
    super.warn(scrub(message), ...rest.map(scrub));
  }
  override debug(message: unknown, ...rest: unknown[]): void {
    super.debug(scrub(message), ...rest.map(scrub));
  }
  override verbose(message: unknown, ...rest: unknown[]): void {
    super.verbose(scrub(message), ...rest.map(scrub));
  }
  override fatal(message: unknown, ...rest: unknown[]): void {
    super.fatal(scrub(message), ...rest.map(scrub));
  }
}

function scrub(value: unknown): unknown {
  if (typeof value === 'string') return redactText(value);
  if (value instanceof Error) return value;
  return redactValue(value);
}

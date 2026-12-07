import { HttpException, HttpStatus } from '@nestjs/common';
import { ERROR_MESSAGES_TR, ErrorCode } from './messages.tr';

/** Domain error carrying a stable machine-readable code (CLAUDE.md §15 error format). */
export class ApiError extends HttpException {
  constructor(
    public readonly code: ErrorCode,
    status: HttpStatus,
    public readonly details?: Record<string, unknown>,
  ) {
    super({ code, message: ERROR_MESSAGES_TR[code], details }, status);
  }
}

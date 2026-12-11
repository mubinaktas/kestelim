import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ApiError } from './api-error';
import { ERROR_MESSAGES_TR, ErrorCode } from './messages.tr';
import { REQUEST_ID_HEADER } from './request-id.middleware';
import type { ErrorReporter } from '../observability/error-reporter';
import { routeLabel } from '../observability/http-telemetry.middleware';

interface ErrorBody {
  code: ErrorCode;
  message: string;
  requestId: string;
  details?: Record<string, unknown>;
}

const STATUS_CODES: Partial<Record<number, ErrorCode>> = {
  [HttpStatus.BAD_REQUEST]: 'VALIDATION_FAILED',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHENTICATED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'MEDIA_TOO_LARGE',
  [HttpStatus.TOO_MANY_REQUESTS]: 'RATE_LIMITED',
};

/** Every error leaves the API as { code, message (TR), requestId } — CLAUDE.md §15. */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpExceptionFilter');

  constructor(private readonly reporter?: ErrorReporter) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();
    const requestId = String(res.getHeader(REQUEST_ID_HEADER) ?? '');

    let status: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR;
    let body: ErrorBody = { code: 'INTERNAL_ERROR', message: ERROR_MESSAGES_TR.INTERNAL_ERROR, requestId };

    if (exception instanceof ApiError) {
      status = exception.getStatus();
      body = { code: exception.code, message: ERROR_MESSAGES_TR[exception.code], requestId };
      if (exception.details) body.details = exception.details;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const code: ErrorCode = STATUS_CODES[status] ?? 'INTERNAL_ERROR';
      body = { code, message: ERROR_MESSAGES_TR[code], requestId };
      if (code === 'VALIDATION_FAILED') {
        const response = exception.getResponse();
        if (typeof response === 'object' && response && 'message' in response) {
          body.details = { fields: response.message };
        }
      }
    }

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        { requestId, method: req.method, path: req.path, err: exception instanceof Error ? exception.stack : exception },
        'Unhandled error',
      );
      this.reporter?.capture(exception, { requestId, method: req.method, route: routeLabel(req) });
    }

    res.status(status).json(body);
  }
}

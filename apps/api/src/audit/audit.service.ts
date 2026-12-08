import { Injectable, Logger } from '@nestjs/common';
import { redactValue } from '../common/redact';
import { AuditRepository } from './audit.repository';

export interface AuditRecordInput {
  actorId: string | null;
  /** Verb in SCREAMING_SNAKE, e.g. APPOINTMENT_CANCELLED, STAFF_LOGIN, ACCOUNT_DELETED. */
  action: string;
  /** Table / aggregate name, e.g. "appointment", "user". */
  entity: string;
  entityId?: string | null;
  diff?: unknown;
  ip?: string | null;
  userAgent?: string | null;
}

/**
 * Writes audit_logs rows (CLAUDE.md §4, §8.2). Secrets are stripped and phone numbers masked
 * before anything is stored. Use `record` when the audit row is part of the operation's
 * guarantees (it throws), `recordSafe` from interceptors where a failed audit must not turn a
 * completed change into a 500.
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly repo: AuditRepository) {}

  async record(input: AuditRecordInput): Promise<void> {
    await this.repo.append({
      actorId: input.actorId,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      diff: input.diff === undefined ? null : redactValue(input.diff),
      ip: input.ip ?? null,
      userAgent: input.userAgent ? input.userAgent.slice(0, 512) : null,
    });
  }

  async recordSafe(input: AuditRecordInput): Promise<void> {
    try {
      await this.record(input);
    } catch (err) {
      this.logger.error(
        `Audit write failed action=${input.action} entity=${input.entity} id=${input.entityId ?? '-'}: ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }
  }
}

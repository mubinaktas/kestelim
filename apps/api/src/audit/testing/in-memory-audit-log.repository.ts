import { AuditLogRepository } from '../audit.repository';
import type { AuditEntry } from '../audit.types';

export class InMemoryAuditLogRepository extends AuditLogRepository {
  readonly rows: (AuditEntry & { createdAt: Date })[] = [];

  append(entry: AuditEntry, at: Date): Promise<void> {
    this.rows.push({ ...entry, createdAt: at });
    return Promise.resolve();
  }

  actions(): string[] {
    return this.rows.map((r) => r.action);
  }
}

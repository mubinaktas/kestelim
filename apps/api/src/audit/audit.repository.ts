import type { AuditEntry } from './audit.types';

/** Abstract class doubles as the Nest DI token; Prisma implementation in ./prisma, in-memory in ./testing. */
export abstract class AuditLogRepository {
  abstract append(entry: AuditEntry, at: Date): Promise<void>;
}

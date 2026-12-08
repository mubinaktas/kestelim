import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogRepository } from '../audit.repository';
import type { AuditEntry } from '../audit.types';

/** Maps an entry to an audit_logs row; also used inside other repositories' transactions. */
export function auditRow(entry: AuditEntry, at: Date): Prisma.AuditLogUncheckedCreateInput {
  return {
    actorId: entry.actorId,
    action: entry.action,
    entity: entry.entity,
    entityId: entry.entityId,
    diff: (entry.diff ?? undefined) as Prisma.InputJsonValue | undefined,
    ip: entry.ip ?? null,
    userAgent: entry.userAgent?.slice(0, 512) ?? null,
    createdAt: at,
  };
}

@Injectable()
export class PrismaAuditLogRepository extends AuditLogRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async append(entry: AuditEntry, at: Date): Promise<void> {
    await this.prisma.auditLog.create({ data: auditRow(entry, at) });
  }
}

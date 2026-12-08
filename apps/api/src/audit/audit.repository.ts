import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface AuditEntry {
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  diff: unknown;
  ip: string | null;
  userAgent: string | null;
}

/** Append-only: there is deliberately no update or delete (the DB trigger also forbids them). */
export abstract class AuditRepository {
  abstract append(entry: AuditEntry): Promise<void>;
}

@Injectable()
export class PrismaAuditRepository extends AuditRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async append(entry: AuditEntry): Promise<void> {
    const { diff, ...rest } = entry;
    const data: Prisma.AuditLogUncheckedCreateInput = { ...rest };
    if (diff !== null && diff !== undefined) data.diff = diff;
    await this.prisma.auditLog.create({ data });
  }
}

export class InMemoryAuditRepository extends AuditRepository {
  readonly entries: AuditEntry[] = [];
  append(entry: AuditEntry): Promise<void> {
    this.entries.push(entry);
    return Promise.resolve();
  }
}

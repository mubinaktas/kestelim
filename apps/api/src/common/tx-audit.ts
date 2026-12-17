import type { Prisma } from '../generated/prisma/client';
import { redactValue } from './redact';

export interface StaffActor {
  actorId: string;
  ip: string | null;
  userAgent: string | null;
}

/**
 * Writes an audit_logs row inside the caller's transaction, so the change and its audit row
 * commit together (K-050 method). Same redaction as AuditService.
 */
export async function auditInTx(
  tx: Prisma.TransactionClient,
  actor: StaffActor,
  entry: { action: string; entity: string; entityId: string; diff: unknown },
): Promise<void> {
  await tx.auditLog.create({
    data: {
      actorId: actor.actorId,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      diff: redactValue(entry.diff) as Prisma.InputJsonValue,
      ip: actor.ip,
      userAgent: actor.userAgent ? actor.userAgent.slice(0, 512) : null,
    },
  });
}

/** Panel request → actor. */
export function staffActor(p: { userId: string }, req: { ip?: string; header(name: string): string | undefined }): StaffActor {
  return { actorId: p.userId, ip: req.ip ?? null, userAgent: req.header('user-agent') ?? null };
}

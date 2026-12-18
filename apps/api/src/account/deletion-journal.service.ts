import { Injectable, Logger } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { Clock } from '../common/clock';
import { PrismaService } from '../prisma/prisma.service';
import { ObjectStorage } from '../storage/object-storage';
import { AccountRepository } from './account.repository';

/** Object-storage prefix of the journal; keys are `<deletedAt ISO>_<user uuid>` — no phone, no name. */
export const DELETION_JOURNAL_PREFIX = 'kvkk/deleted-accounts/';
/** Longer than the oldest restorable database backup (30 days, K-105) plus a margin. */
export const DELETION_JOURNAL_KEEP_DAYS = 40;
const DAY_MS = 86_400_000;
const KEY = /^kvkk\/deleted-accounts\/(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)_([0-9a-f-]{36})$/;

export function journalKey(userId: string, deletedAt: Date): string {
  return `${DELETION_JOURNAL_PREFIX}${deletedAt.toISOString()}_${userId}`;
}

export function parseJournalKey(key: string): { userId: string; deletedAt: Date } | null {
  const m = KEY.exec(key);
  return m ? { deletedAt: new Date(m[1]), userId: m[2] } : null;
}

/**
 * KVKK deletion journal (K-114). A database restore brings back an older copy in which people who deleted their
 * account *after* that backup are active again — and the audit row of their deletion is lost with it. So every
 * deletion is also written outside the database, to object storage (backed up separately, docs/YEDEK-TATBIKAT.md),
 * and after a restore `npm run kvkk:replay-deletions` deletes those accounts again with their original time.
 */
@Injectable()
export class DeletionJournalService {
  private readonly logger = new Logger(DeletionJournalService.name);

  constructor(
    private readonly storage: ObjectStorage,
    private readonly prisma: PrismaService,
    private readonly repo: AccountRepository,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  /** Called right after a deletion; never fails the deletion (the hourly sync writes what is missing). */
  async record(userId: string, deletedAt: Date): Promise<boolean> {
    try {
      await this.storage.put(journalKey(userId, deletedAt), Buffer.alloc(0), 'application/octet-stream');
      return true;
    } catch (err) {
      this.logger.warn(`deletion journal write failed (the hourly sync retries): ${err instanceof Error ? err.message : String(err)}`);
      return false;
    }
  }

  /**
   * Hourly: every deletion of the last KEEP days is in the journal; journal entries older than that are removed
   * (the deleted accounts are anonymized after 30 days and no older backup is kept).
   */
  async sync(): Promise<{ written: number; pruned: number } | { skipped: 'storage-unavailable' }> {
    let keys: string[];
    try {
      keys = await this.storage.list(DELETION_JOURNAL_PREFIX);
    } catch {
      return { skipped: 'storage-unavailable' };
    }
    const now = this.clock.now();
    const since = new Date(now.getTime() - DELETION_JOURNAL_KEEP_DAYS * DAY_MS);
    const have = new Set(keys);
    const deleted = await this.prisma.user.findMany({
      where: { status: 'DELETED', deletedAt: { gte: since } },
      select: { id: true, deletedAt: true },
    });
    let written = 0;
    for (const u of deleted) {
      const key = journalKey(u.id, u.deletedAt!);
      if (!have.has(key) && (await this.record(u.id, u.deletedAt!))) written += 1;
    }
    let pruned = 0;
    for (const key of keys) {
      const entry = parseJournalKey(key);
      if (entry && entry.deletedAt < since) {
        await this.storage.delete(key).catch(() => undefined);
        pruned += 1;
      }
    }
    if (written || pruned) this.logger.log(`deletion journal: written=${written} pruned=${pruned}`);
    return { written, pruned };
  }

  /**
   * After a database restore: every journaled account that is active in the restored database is deleted again, with
   * its original deletion time (so anonymization still happens 30 days after the person asked). Idempotent.
   */
  async replay(): Promise<{ entries: number; replayed: number; alreadyDeleted: number; notInDatabase: number }> {
    const entries = (await this.storage.list(DELETION_JOURNAL_PREFIX)).map(parseJournalKey).filter((e): e is NonNullable<typeof e> => !!e);
    let replayed = 0;
    let alreadyDeleted = 0;
    let notInDatabase = 0;
    for (const e of entries) {
      const user = await this.prisma.user.findUnique({ where: { id: e.userId }, select: { status: true } });
      if (!user) {
        notInDatabase += 1; // created after the backup was taken: nothing to undo
        continue;
      }
      if (user.status !== 'ACTIVE' || !(await this.repo.markDeleted(e.userId, e.deletedAt))) {
        alreadyDeleted += 1;
        continue;
      }
      replayed += 1;
      await this.audit.record({
        actorId: null,
        action: 'ACCOUNT_DELETION_REPLAYED',
        entity: 'user',
        entityId: e.userId,
        diff: { originalDeletedAt: e.deletedAt.toISOString(), replayedAt: this.clock.now().toISOString() },
      });
    }
    return { entries: entries.length, replayed, alreadyDeleted, notInDatabase };
  }
}

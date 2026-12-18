import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { InMemoryObjectStorage, ObjectStorage } from '../storage/object-storage';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { DELETION_JOURNAL_PREFIX, DeletionJournalService, journalKey, parseJournalKey } from './deletion-journal.service';

const DAY = 86_400_000;

/** KVKK deletion journal outside the database and its replay after a restore (K-114). */
describeDb('Deletion journal on real PostgreSQL', () => {
  let db: TestDatabase;
  let t: TestApp;
  let journal: DeletionJournalService;
  const storage = new InMemoryObjectStorage();
  const http = () => request(t.app.getHttpServer());
  let seq = 0;

  async function citizen() {
    seq += 1;
    const u = await db.prisma.user.create({ data: { phoneE164: `+90536${String(seq).padStart(7, '0')}`, fullName: `[ÖRNEK] Silinecek ${seq}` } });
    return { id: u.id, auth: { Authorization: `Bearer ${t.app.get(JwtService).sign({ sub: u.id, role: 'CITIZEN', typ: 'citizen' })}` } };
  }
  const journalKeys = () => [...storage.objects.keys()].filter((k) => k.startsWith(DELETION_JOURNAL_PREFIX));

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url, {}, [[ObjectStorage, storage]]);
    journal = t.app.get(DeletionJournalService);
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('keys carry only the time and the account uuid', () => {
    const at = new Date('2026-12-18T07:57:14.123Z');
    const key = journalKey('0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b', at);
    expect(key).toBe('kvkk/deleted-accounts/2026-12-18T07:57:14.123Z_0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b');
    expect(parseJournalKey(key)).toEqual({ userId: '0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b', deletedAt: at });
    expect(parseJournalKey('kvkk/deleted-accounts/garbage')).toBeNull();
  });

  it('a deletion is journaled at once; after "restoring an older backup" the replay deletes the account again', async () => {
    const c = await citizen();
    await http().delete('/api/v1/me').set(c.auth).expect(204);
    const deleted = await db.prisma.user.findUniqueOrThrow({ where: { id: c.id } });
    expect(journalKeys()).toContain(journalKey(c.id, deleted.deletedAt!));

    // The restored database predates the deletion: the account is active again, with a live session.
    await db.prisma.user.update({
      where: { id: c.id },
      data: { status: 'ACTIVE', deletedAt: null, phoneE164: deleted.deletedPhoneE164, deletedPhoneE164: null },
    });
    await db.prisma.refreshToken.create({
      data: { userId: c.id, familyId: '00000000-0000-7000-8000-00000000c114', tokenHash: `restored-${c.id}`, expiresAt: new Date(Date.now() + DAY) },
    });
    await http().get('/api/v1/me').set(c.auth).expect(200); // the resurrected account works — this is the risk

    const result = await journal.replay();
    expect(result.replayed).toBe(1);
    const again = await db.prisma.user.findUniqueOrThrow({ where: { id: c.id } });
    expect(again).toMatchObject({ status: 'DELETED', phoneE164: null, deletedAt: deleted.deletedAt }); // original time: anonymized 30 days after the request
    expect(await db.prisma.refreshToken.count({ where: { userId: c.id, revokedAt: null } })).toBe(0);
    await http().get('/api/v1/me').set(c.auth).expect(401);
    const audit = await db.prisma.auditLog.findFirstOrThrow({ where: { action: 'ACCOUNT_DELETION_REPLAYED', entityId: c.id } });
    expect(audit.actorId).toBeNull();

    // Idempotent; accounts created after the backup (not in this database) are left alone.
    await storage.put(journalKey('0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b', new Date()), Buffer.alloc(0), 'application/octet-stream');
    const second = await journal.replay();
    expect(second.replayed).toBe(0);
    expect(second.notInDatabase).toBe(1);
    expect(second.alreadyDeleted).toBeGreaterThanOrEqual(1);
  });

  it('the deletion never fails on storage; the hourly sync writes the missing entry and prunes entries older than 40 days', async () => {
    const c = await citizen();
    storage.failPuts = true;
    try {
      await http().delete('/api/v1/me').set(c.auth).expect(204);
    } finally {
      storage.failPuts = false;
    }
    const deleted = await db.prisma.user.findUniqueOrThrow({ where: { id: c.id } });
    expect(journalKeys()).not.toContain(journalKey(c.id, deleted.deletedAt!));

    const old = journalKey('0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5c', new Date(Date.now() - 41 * DAY));
    await storage.put(old, Buffer.alloc(0), 'application/octet-stream');
    const r = await journal.sync();
    expect(r).toMatchObject({ pruned: 1 });
    expect((r as { written: number }).written).toBeGreaterThanOrEqual(1);
    expect(journalKeys()).toContain(journalKey(c.id, deleted.deletedAt!));
    expect(journalKeys()).not.toContain(old);
    expect(await journal.sync()).toEqual({ written: 0, pruned: 0 });
  });
});

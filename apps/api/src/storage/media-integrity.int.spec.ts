import type { PrismaService } from '../prisma/prisma.service';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { MediaIntegrityService } from './media-integrity.service';
import { InMemoryObjectStorage } from './object-storage';

/** Post-restore photo check (docs/YEDEK-TATBIKAT.md, K-113). */
describeDb('Media integrity check on real PostgreSQL', () => {
  let db: TestDatabase;

  beforeAll(async () => {
    db = await createTestDatabase();
  }, 90_000);

  afterAll(async () => {
    await db?.drop();
  });

  it('reports referenced and missing objects per table; infected rows are skipped; read-only', async () => {
    const storage = new InMemoryObjectStorage();
    const category = await db.prisma.complaintCategory.create({ data: { slug: 'ornek-yol', name: '[ÖRNEK] Yol' } });
    const complaint = await db.prisma.complaint.create({
      data: { trackingNo: 'KST-2026-000901', categoryId: category.id, title: '[ÖRNEK] Çukur', description: '[ÖRNEK]', slaDueAt: new Date() },
    });
    const media = (fileKey: string, thumbKey: string | null, scanStatus: 'CLEAN' | 'INFECTED' = 'CLEAN') =>
      db.prisma.complaintMedia.create({ data: { complaintId: complaint.id, fileKey, thumbKey, mime: 'image/jpeg', size: 10, scanStatus } });

    await media('complaints/a.jpg', 'complaints/a.thumb.jpg');
    await media('complaints/b.jpg', null); // file lost after the restore
    await media('complaints/virus.jpg', null, 'INFECTED'); // deleted on purpose
    await db.prisma.galleryPhoto.create({ data: { fileKey: 'gallery/g.jpg', title: '[ÖRNEK]', photographer: '[ÖRNEK]', license: 'OWN_WORK' } });
    for (const k of ['complaints/a.jpg', 'complaints/a.thumb.jpg', 'gallery/g.jpg', 'orphan/not-in-db.jpg']) await storage.put(k, Buffer.from('x'), 'image/jpeg');

    const report = await new MediaIntegrityService(db.prisma as unknown as PrismaService, storage).check({ concurrency: 2 });
    expect(report.ok).toBe(false);
    expect(report.tables).toEqual([
      { table: 'complaint_media', referenced: 3, missing: 1 },
      { table: 'community_media', referenced: 0, missing: 0 },
      { table: 'gallery_photos', referenced: 1, missing: 0 },
    ]);
    expect(report.sample).toEqual(['complaints/b.jpg']);
    expect(storage.objects.size).toBe(4); // nothing written or deleted

    await storage.put('complaints/b.jpg', Buffer.from('x'), 'image/jpeg');
    expect((await new MediaIntegrityService(db.prisma as unknown as PrismaService, storage).check()).ok).toBe(true);
  });
});

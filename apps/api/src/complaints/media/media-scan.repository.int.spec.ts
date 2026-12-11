import { PrismaService } from '../../prisma/prisma.service';
import { createTestDatabase, describeDb, TestDatabase } from '../../testing/db';
import { PrismaMediaScanRepository } from './media-scan.repository';

describeDb('PrismaMediaScanRepository on real PostgreSQL (K-081)', () => {
  let db: TestDatabase;
  let repo: PrismaMediaScanRepository;
  let complaintId: string;

  beforeAll(async () => {
    db = await createTestDatabase();
    repo = new PrismaMediaScanRepository(db.prisma as unknown as PrismaService);
    const category = await db.prisma.complaintCategory.create({ data: { slug: 'ornek', name: '[ÖRNEK] Konu' } });
    complaintId = (
      await db.prisma.complaint.create({
        data: { trackingNo: 'KST-2026-900001', categoryId: category.id, title: '[ÖRNEK]', description: '[ÖRNEK]', slaDueAt: new Date() },
      })
    ).id;
  }, 90_000);

  afterAll(() => db?.drop());

  it('queues PENDING/UNSCANNED oldest first under the attempt limit; complete and fail update the row', async () => {
    const mk = (n: number, scanStatus: 'PENDING' | 'UNSCANNED' | 'CLEAN', scanAttempts = 0) =>
      db.prisma.complaintMedia.create({
        data: {
          complaintId,
          fileKey: `complaints/x/${n}.jpg`,
          mime: 'image/jpeg',
          size: 10,
          scanStatus,
          scanAttempts,
          createdAt: new Date(Date.UTC(2026, 11, 8, 10, n)),
        },
      });
    const a = await mk(1, 'PENDING');
    const b = await mk(2, 'UNSCANNED');
    await mk(3, 'CLEAN');
    await mk(4, 'PENDING', 5);

    expect((await repo.nextBatch(['PENDING'], 5, 10)).map((t) => t.id)).toEqual([a.id]);
    expect((await repo.nextBatch(['PENDING', 'UNSCANNED'], 5, 10)).map((t) => t.id)).toEqual([a.id, b.id]);
    expect(await repo.nextBatch(['PENDING', 'UNSCANNED'], 5, 1)).toHaveLength(1);

    const at = new Date('2026-12-08T11:00:00Z');
    await repo.complete(a.id, 'CLEAN', 'complaints/x/1.jpg.thumb.jpg', at);
    await repo.fail(b.id, false, at);
    await repo.fail(b.id, true, at);
    const rows = await db.prisma.complaintMedia.findMany({ where: { id: { in: [a.id, b.id] } }, orderBy: { createdAt: 'asc' } });
    expect(rows[0]).toMatchObject({ scanStatus: 'CLEAN', thumbKey: 'complaints/x/1.jpg.thumb.jpg', scanAttempts: 1, scannedAt: at });
    expect(rows[1]).toMatchObject({ scanStatus: 'FAILED', scanAttempts: 2, scannedAt: at });
  });
});

import type { PrismaService } from '../../prisma/prisma.service';
import { createTestDatabase, describeDb, type TestDatabase } from '../../testing/db';
import { truncate } from '../../testing/truncate';
import { PrismaLocalInfoRepository } from './prisma-local-info.repository';

const NOW = new Date('2026-12-09T09:00:00.000Z');
const hours = (h: number) => new Date(NOW.getTime() + h * 3600_000);

describeDb('PrismaLocalInfoRepository (PostgreSQL)', () => {
  let db: TestDatabase;
  let prisma: PrismaService;
  let repo: PrismaLocalInfoRepository;

  beforeAll(async () => {
    db = await createTestDatabase();
    prisma = db.prisma as unknown as PrismaService;
    repo = new PrismaLocalInfoRepository(prisma);
  }, 60_000);

  afterAll(() => db?.drop());

  beforeEach(async () => {
    await truncate(prisma, ['announcements', 'emergency_contacts', 'gallery_photos', 'neighborhoods']);
  });

  const announcement = (title: string, over: Record<string, unknown> = {}) =>
    prisma.announcement.create({
      data: { title, body: '[ÖRNEK]', type: 'ANNOUNCEMENT', publishStartAt: hours(-1), ...over },
    });

  it('returns announcements in their publish window, not deleted', async () => {
    await announcement('yayında');
    await announcement('açık uçlu', { publishEndAt: null });
    await announcement('gelecek', { publishStartAt: hours(1) });
    await announcement('bitti', { publishEndAt: hours(-0.5) });
    await announcement('bitiş anı', { publishEndAt: NOW });
    await announcement('silindi', { deletedAt: hours(-0.1) });

    const titles = (await repo.findPublishedAnnouncements(NOW)).map((a) => a.title).sort();
    expect(titles).toEqual(['açık uçlu', 'yayında']);
  });

  it('filters uuid[] targets: district-wide (empty array) or containing the neighborhood', async () => {
    const [mine, other] = await Promise.all([
      prisma.neighborhood.create({ data: { name: '[ÖRNEK] A' } }),
      prisma.neighborhood.create({ data: { name: '[ÖRNEK] B' } }),
    ]);
    await announcement('ilçe');
    await announcement('benim', { targetNeighborhoodIds: [mine.id] });
    await announcement('ikisi', { targetNeighborhoodIds: [other.id, mine.id] });
    await announcement('başka', { targetNeighborhoodIds: [other.id] });

    const forMine = (await repo.findPublishedAnnouncements(NOW, mine.id)).map((a) => a.title).sort();
    expect(forMine).toEqual(['benim', 'ikisi', 'ilçe']);
    expect(await repo.findPublishedAnnouncements(NOW)).toHaveLength(4);
    expect(await repo.neighborhoodExists(mine.id)).toBe(true);
    expect(await repo.neighborhoodExists('00000000-0000-4000-8000-000000000000')).toBe(false);
  });

  it('finds a started announcement by id even after it ended, but not a deleted or future one', async () => {
    const ended = await announcement('bitti', { publishEndAt: hours(-0.5) });
    const future = await announcement('gelecek', { publishStartAt: hours(2) });
    const deleted = await announcement('silindi', { deletedAt: hours(-0.1) });

    expect((await repo.findAnnouncement(ended.id, NOW))?.title).toBe('bitti');
    expect(await repo.findAnnouncement(future.id, NOW)).toBeNull();
    expect(await repo.findAnnouncement(deleted.id, NOW)).toBeNull();
  });

  it('lists only active gallery photos in display order', async () => {
    const photo = { photographer: '[ÖRNEK] Fotoğrafçı', license: 'OWN_WORK' as const };
    await prisma.galleryPhoto.createMany({
      data: [
        { fileKey: 'b.webp', title: 'ikinci', sortOrder: 2, ...photo },
        { fileKey: 'a.webp', title: 'birinci', sortOrder: 1, ...photo },
        { fileKey: 'c.webp', title: 'pasif', sortOrder: 0, active: false, ...photo },
      ],
    });
    expect((await repo.listGallery()).map((p) => p.title)).toEqual(['birinci', 'ikinci']);
  });

  it('reads emergency contacts and neighborhoods with their sources', async () => {
    const checked = new Date('2026-12-07T09:00:00.000Z');
    await prisma.emergencyContact.create({
      data: { name: 'Acil Çağrı Merkezi', number: '112', category: 'ACIL', source: 'https://example.test', sourceCheckedAt: checked },
    });
    await prisma.neighborhood.create({ data: { name: '[ÖRNEK] C', muhtarName: '[ÖRNEK] Muhtar', source: 'test' } });

    expect(await repo.listEmergencyContacts()).toEqual([
      expect.objectContaining({ number: '112', sourceCheckedAt: checked }),
    ]);
    expect(await repo.listNeighborhoods()).toEqual([expect.objectContaining({ muhtarName: '[ÖRNEK] Muhtar' })]);
  });
});

import { FakeClock } from '../auth/testing/in-memory-repositories';
import { ApiError } from '../common/api-error';
import { LocalInfoService } from './local-info.service';
import { InMemoryLocalInfoRepository } from './testing/in-memory-local-info.repository';

// All data is [ÖRNEK].
const NOW = new Date('2026-12-09T09:00:00Z');
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000);
const hoursLater = (h: number) => new Date(NOW.getTime() + h * 3600_000);

function setup(mediaPublicBaseUrl: string | null = null) {
  const repo = new InMemoryLocalInfoRepository();
  const service = new LocalInfoService(repo, new FakeClock(NOW), { mediaPublicBaseUrl });
  return { repo, service };
}

const announcement = (over: Partial<Parameters<InMemoryLocalInfoRepository['addAnnouncement']>[0]> = {}) => ({
  title: '[ÖRNEK] Duyuru',
  body: '[ÖRNEK] metin',
  imageUrl: null,
  type: 'ANNOUNCEMENT' as const,
  publishStartAt: hoursAgo(1),
  publishEndAt: null,
  targetNeighborhoodIds: [],
  ...over,
});

describe('LocalInfoService.announcements', () => {
  it('shows only what is published now and not deleted', async () => {
    const { repo, service } = setup();
    const live = repo.addAnnouncement(announcement({ title: 'yayında' }));
    repo.addAnnouncement(announcement({ title: 'gelecek', publishStartAt: hoursLater(1) }));
    repo.addAnnouncement(announcement({ title: 'bitti', publishEndAt: hoursAgo(0.5) }));
    repo.addAnnouncement(announcement({ title: 'bitiş anı', publishEndAt: NOW }));
    repo.addAnnouncement(announcement({ title: 'silindi', deletedAt: hoursAgo(0.2) }));

    const page = await service.announcements({ limit: 20, offset: 0 });
    expect(page.items.map((a) => a.id)).toEqual([live.id]);
    expect(page.items[0]).toMatchObject({ districtWide: true, active: true });
  });

  it('puts emergencies and outages before ordinary news and events, newest first within a kind', async () => {
    const { repo, service } = setup();
    repo.addAnnouncement(announcement({ title: 'etkinlik', type: 'EVENT', publishStartAt: hoursAgo(0.1) }));
    repo.addAnnouncement(announcement({ title: 'eski duyuru', publishStartAt: hoursAgo(5) }));
    repo.addAnnouncement(announcement({ title: 'yeni duyuru', publishStartAt: hoursAgo(2) }));
    repo.addAnnouncement(announcement({ title: 'kesinti', type: 'OUTAGE', publishStartAt: hoursAgo(3) }));
    repo.addAnnouncement(announcement({ title: 'acil', type: 'EMERGENCY', publishStartAt: hoursAgo(4) }));

    const page = await service.announcements({ limit: 20, offset: 0 });
    expect(page.items.map((a) => a.title)).toEqual(['acil', 'kesinti', 'yeni duyuru', 'eski duyuru', 'etkinlik']);
  });

  it('filters by neighborhood: district-wide plus that neighborhood only', async () => {
    const { repo, service } = setup();
    const mine = repo.addNeighborhood({ name: '[ÖRNEK] Benim Mahallem' });
    const other = repo.addNeighborhood({ name: '[ÖRNEK] Başka Mahalle' });
    repo.addAnnouncement(announcement({ title: 'ilçe' }));
    repo.addAnnouncement(announcement({ title: 'benim', targetNeighborhoodIds: [mine.id] }));
    repo.addAnnouncement(announcement({ title: 'başka', targetNeighborhoodIds: [other.id] }));

    const filtered = await service.announcements({ neighborhoodId: mine.id, limit: 20, offset: 0 });
    expect(filtered.items.map((a) => a.title).sort()).toEqual(['benim', 'ilçe']);
    const all = await service.announcements({ limit: 20, offset: 0 });
    expect(all.total).toBe(3);
  });

  it('rejects an unknown neighborhood', async () => {
    const { service } = setup();
    await expect(
      service.announcements({ neighborhoodId: '00000000-0000-4000-8000-000000000000', limit: 20, offset: 0 }),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it('pages with limit and offset and reports the total', async () => {
    const { repo, service } = setup();
    for (let i = 0; i < 5; i++) repo.addAnnouncement(announcement({ title: `d${i}`, publishStartAt: hoursAgo(i + 1) }));
    const page = await service.announcements({ limit: 2, offset: 2 });
    expect(page.total).toBe(5);
    expect(page.items.map((a) => a.title)).toEqual(['d2', 'd3']);
  });

  it('opens an ended announcement by id (old push links) but marks it inactive', async () => {
    const { repo, service } = setup();
    const ended = repo.addAnnouncement(announcement({ publishEndAt: hoursAgo(0.5) }));
    await expect(service.announcement(ended.id)).resolves.toMatchObject({ id: ended.id, active: false });

    const future = repo.addAnnouncement(announcement({ publishStartAt: hoursLater(2) }));
    await expect(service.announcement(future.id)).rejects.toBeInstanceOf(ApiError);
  });
});

describe('LocalInfoService reference lists', () => {
  it('orders emergency contacts by sort order, then name', async () => {
    const { repo, service } = setup();
    const base = { category: 'ACIL', source: 'https://example.test', sourceCheckedAt: NOW };
    repo.contacts.push(
      { id: '3', name: 'BUSKİ Arıza', number: '185', sortOrder: 2, ...base },
      { id: '2', name: 'UEDAŞ Arıza', number: '186', sortOrder: 2, ...base },
      { id: '1', name: 'Acil Çağrı', number: '112', sortOrder: 1, ...base },
    );
    expect((await service.emergencyContacts()).map((c) => c.number)).toEqual(['112', '185', '186']);
  });

  it('sorts neighborhoods in Turkish order and groups muhtar fields', async () => {
    const { repo, service } = setup();
    repo.addNeighborhood({ name: '[ÖRNEK] Dere' });
    repo.addNeighborhood({ name: '[ÖRNEK] Çay', muhtarName: '[ÖRNEK] Ad Soyad', muhtarPhone: '0224 000 00 00' });
    repo.addNeighborhood({ name: '[ÖRNEK] Cami' });

    const list = await service.neighborhoods();
    expect(list.map((n) => n.name)).toEqual(['[ÖRNEK] Cami', '[ÖRNEK] Çay', '[ÖRNEK] Dere']);
    expect(list[1].muhtar).toEqual({ name: '[ÖRNEK] Ad Soyad', phone: '0224 000 00 00', address: null, photoUrl: null });
    expect(list[0].muhtar).toBeNull();
  });

  it('builds photo URLs only when the media CDN is configured', async () => {
    const photo = {
      id: 'p1',
      fileKey: 'gallery/kestel manzara.webp',
      title: '[ÖRNEK] Manzara',
      locationName: null,
      photographer: '[ÖRNEK] Fotoğrafçı',
      license: 'OWN_WORK' as const,
      licenseNote: null,
      sourceUrl: null,
      active: true,
      sortOrder: 0,
    };

    const without = setup();
    without.repo.photos.push(photo);
    expect((await without.service.gallery())[0].url).toBeNull();

    const withCdn = setup('https://cdn.example.test/media/');
    withCdn.repo.photos.push(photo, { ...photo, id: 'p2', active: false });
    const gallery = await withCdn.service.gallery();
    expect(gallery).toHaveLength(1);
    expect(gallery[0]).toMatchObject({
      url: 'https://cdn.example.test/media/gallery/kestel%20manzara.webp',
      photographer: '[ÖRNEK] Fotoğrafçı',
    });
  });
});

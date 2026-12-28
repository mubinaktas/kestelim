import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { importSiteBundle, type SiteBundle } from './site-import';

const url = 'https://ornek.test/';
const bundle: SiteBundle = {
  readOn: '2026-12-28',
  items: [
    { key: 'site:haber', section: 'NEWS', title: '[ÖRNEK] Haber', body: 'Metin', imageUrl: `${url}h.webp`, startsOn: '2026-12-20', source: `${url}haber` },
    { key: 'faq:0', section: 'FAQ', title: '[ÖRNEK] Soru', body: 'Yanıt', source: url },
  ],
  announcements: [{ title: '[ÖRNEK] Duyuru', body: 'Metin', day: '2026-11-24', imageUrl: `${url}d.webp`, url }],
  events: [{ title: '[ÖRNEK] Konser', body: 'Metin', day: '2026-12-21', imageUrl: `${url}e.webp`, url: `${url}konser` }],
  contacts: [{ name: '[ÖRNEK] Kurum', number: '0224 000 00 00', source: url }],
  hoods: [{ name: '[ÖRNEK] Mahalle', muhtarName: '[ÖRNEK] Muhtar', muhtarPhone: '02240000000', imageUrl: `${url}m.webp`, source: url }, { name: '[ÖRNEK] Var olan', muhtarName: '[ÖRNEK] Yeni ad', source: url }],
  markets: [{ name: '[ÖRNEK] Pazar', weekday: 3, address: 'Adres', goods: 'Sebze', lat: null, lng: null, hood: '[ÖRNEK] Mahalle', source: url }],
  points: [{ name: '[ÖRNEK] Okul', category: 'SCHOOL', address: null, lat: 40.2, lng: 29.2, description: null, hood: '[ÖRNEK] Mahalle', imageUrl: 'places/ornek.jpg', source: url }],
  pharmacies: [{ name: '[ÖRNEK] Eczane', address: 'Adres', phone: null, lat: null, lng: null, source: url }],
};

describeDb('Content of the municipality’s sites into the panel (K-278)', () => {
  let db: TestDatabase;
  beforeAll(async () => {
    db = await createTestDatabase();
  }, 90_000);
  afterAll(async () => db?.drop());

  it('adds what is missing with its picture and source, once, and leaves what the panel changed', async () => {
    const own = await db.prisma.neighborhood.create({ data: { name: '[ÖRNEK] Var olan', muhtarName: '[ÖRNEK] Paneldeki ad' } });
    expect(await importSiteBundle(db.prisma, bundle)).toEqual({ content: 2, announcements: 1, events: 1, contacts: 1, neighborhoods: 1, markets: 1, pois: 1, pharmacies: 1 });
    expect((await db.prisma.neighborhood.findUniqueOrThrow({ where: { id: own.id } })).muhtarName).toBe('[ÖRNEK] Paneldeki ad');

    const a = await db.prisma.announcement.findFirstOrThrow();
    expect(a).toMatchObject({ imageUrl: `${url}d.webp`, pushRequestedAt: null, publishStartAt: new Date('2026-11-23T21:00:00Z') });
    const e = await db.prisma.event.findFirstOrThrow();
    expect(e).toMatchObject({ imageUrl: `${url}e.webp`, startsAt: new Date('2026-12-20T21:00:00Z'), endsAt: new Date('2026-12-21T20:59:00Z') });
    const hood = await db.prisma.neighborhood.findUniqueOrThrow({ where: { name: '[ÖRNEK] Mahalle' } });
    expect(hood.muhtarPhotoUrl).toBe(`${url}m.webp`);
    expect(await db.prisma.poi.findFirstOrThrow()).toMatchObject({ imageUrl: 'places/ornek.jpg', neighborhoodId: hood.id });
    const market = await db.prisma.market.findFirstOrThrow({ include: { schedule: true } });
    expect(market.schedule).toMatchObject([{ weekday: 2, opensAtMinute: 0, closesAtMinute: 1440 }]);
    expect(await db.prisma.appContentItem.findUniqueOrThrow({ where: { key: 'site:haber' } })).toMatchObject({ source: `${url}haber`, startsOn: new Date('2026-12-20T00:00:00Z') });

    await db.prisma.appContentItem.update({ where: { key: 'faq:0' }, data: { body: 'Panelde düzeltildi' } });
    expect(Object.values(await importSiteBundle(db.prisma, bundle)).every((n) => n === 0)).toBe(true);
    expect((await db.prisma.appContentItem.findUniqueOrThrow({ where: { key: 'faq:0' } })).body).toBe('Panelde düzeltildi');
  });
});

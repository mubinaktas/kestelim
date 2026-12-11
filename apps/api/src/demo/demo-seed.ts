import type { PrismaClient } from '../generated/prisma/client';

/**
 * Demo data for showing KESTELİM to the municipality (CLAUDE.md §13 Faz 5, K-107).
 *
 * Rules (CLAUDE.md §0.2):
 *  - Every invented record says so: names/titles start with "[DEMO]", addresses say they are not real.
 *  - No people: no citizen accounts, no phone numbers, no muhtar names. The presenter signs in with
 *    their own phone on the demo server (console SMS) and staff accounts come from `staff:create`.
 *  - No pharmacies or duty shifts: a made-up "on duty" pharmacy could send someone to a closed door.
 *    The demo shows the real source (if permitted) or the panel's manual entry, live.
 *  - The only real-world data are the emergency numbers already verified in docs/VERI-KAYNAKLARI.md
 *    §5 (K-024), with their source and check date.
 *  - Fixed ids, upserts: running it again refreshes the demo, it does not duplicate it.
 */
export const DEMO = '[DEMO]';

const id = (n: number) => `00000000-0000-4000-8000-0000de${String(n).padStart(6, '0')}`;

export const DEMO_IDS = {
  neighborhoods: [id(1), id(2), id(3)],
  unitDesk: id(10),
  unitLibrary: id(11),
  serviceA: id(20),
  serviceB: id(21),
  categories: [id(30), id(31), id(32), id(33)],
  market: id(40),
  announcements: [id(50), id(51)],
  contacts: [id(60), id(61), id(62)],
} as const;

/** Verified public numbers (docs/VERI-KAYNAKLARI.md §5, checked 2026-12-07). Not demo data: real and sourced. */
const VERIFIED_CONTACTS = [
  { id: DEMO_IDS.contacts[0], name: 'Acil Çağrı (sağlık, itfaiye, polis, jandarma, AFAD)', number: '112', category: 'ACIL', sortOrder: 0, source: 'https://bursa.afad.gov.tr/acil-durumda-tek-numara-112-merkezicerik' },
  { id: DEMO_IDS.contacts[1], name: 'BUSKİ su ve kanalizasyon arıza', number: '185', category: 'ARIZA', sortOrder: 10, source: 'https://www.buski.gov.tr' },
  { id: DEMO_IDS.contacts[2], name: 'UEDAŞ elektrik arıza', number: '186', category: 'ARIZA', sortOrder: 11, source: 'https://www.uedas.com.tr' },
];
const CONTACTS_CHECKED_AT = new Date('2026-12-07T00:00:00Z');

const NOT_REAL_ADDRESS = `${DEMO} Gerçek bir adres değildir`;

export interface DemoSeedResult {
  neighborhoods: number;
  units: number;
  services: number;
  slotsCreated: number;
  desks: number;
  categories: number;
  markets: number;
  announcements: number;
  emergencyContacts: number;
}

export async function seedDemo(
  prisma: PrismaClient,
  opts: { now: Date; generateSlots: (serviceId: string) => Promise<number> },
): Promise<DemoSeedResult> {
  const today = new Date(`${opts.now.toISOString().slice(0, 10)}T00:00:00Z`);

  const neighborhoodNames = ['Mahalle A', 'Mahalle B', 'Mahalle C'];
  for (const [i, nid] of DEMO_IDS.neighborhoods.entries()) {
    const name = `${DEMO} ${neighborhoodNames[i]}`;
    await prisma.neighborhood.upsert({ where: { id: nid }, create: { id: nid, name }, update: { name } });
  }

  const units = [
    { id: DEMO_IDS.unitDesk, name: `${DEMO} Örnek Müdürlük`, description: `${DEMO} Randevu akışını göstermek için örnek birim.` },
    { id: DEMO_IDS.unitLibrary, name: `${DEMO} Örnek Kütüphane`, description: `${DEMO} Masa rezervasyonunu göstermek için örnek kütüphane.` },
  ];
  for (const u of units) {
    const data = { name: u.name, description: u.description, address: NOT_REAL_ADDRESS, active: true };
    await prisma.unit.upsert({ where: { id: u.id }, create: { id: u.id, ...data }, update: data });
  }

  const services = [
    {
      id: DEMO_IDS.serviceA,
      name: `${DEMO} Örnek başvuru görüşmesi`,
      description: `${DEMO} Belge kontrol listesini ve randevu akışını göstermek içindir.`,
      requiredDocuments: [`${DEMO} Örnek belge 1`, `${DEMO} Örnek belge 2`],
      durationMinutes: 20,
      capacity: 2,
    },
    {
      id: DEMO_IDS.serviceB,
      name: `${DEMO} Örnek bilgi masası`,
      description: `${DEMO} Kısa görüşmeler için örnek hizmet.`,
      requiredDocuments: [],
      durationMinutes: 15,
      capacity: 1,
    },
  ];
  let slotsCreated = 0;
  for (const s of services) {
    const data = {
      unitId: DEMO_IDS.unitDesk,
      name: s.name,
      description: s.description,
      requiredDocuments: s.requiredDocuments,
      durationMinutes: s.durationMinutes,
      active: true,
    };
    await prisma.service.upsert({ where: { id: s.id }, create: { id: s.id, ...data }, update: data });
    // Weekdays 09:00–12:00 and 13:30–16:30 (an example week, not the municipality's real hours).
    await prisma.slotTemplate.deleteMany({ where: { serviceId: s.id } });
    await prisma.slotTemplate.createMany({
      data: [0, 1, 2, 3, 4].flatMap((weekday) => [
        { serviceId: s.id, weekday, startMinute: 540, endMinute: 720, slotMinutes: s.durationMinutes, capacity: s.capacity, activeFrom: today },
        { serviceId: s.id, weekday, startMinute: 810, endMinute: 990, slotMinutes: s.durationMinutes, capacity: s.capacity, activeFrom: today },
      ]),
    });
    slotsCreated += await opts.generateSlots(s.id);
  }

  await prisma.libraryRules.upsert({
    where: { unitId: DEMO_IDS.unitLibrary },
    create: { unitId: DEMO_IDS.unitLibrary },
    update: {},
  });
  const deskCount = 12;
  for (let i = 1; i <= deskCount; i += 1) {
    const deskId = id(100 + i);
    const data = {
      unitId: DEMO_IDS.unitLibrary,
      type: 'DESK' as const,
      name: `${DEMO} Masa ${i}`,
      zone: `${DEMO} Salon`,
      features: i <= 4 ? ['POWER'] : i >= 10 ? ['WINDOW'] : [],
      layoutX: ((i - 1) % 6) * 150 + 50,
      layoutY: i <= 6 ? 150 : 450,
      active: true,
    };
    await prisma.libraryResource.upsert({ where: { id: deskId }, create: { id: deskId, ...data }, update: data });
  }

  const categories = [
    { slug: 'demo-yol', name: 'Yol / kaldırım', accepts: true },
    { slug: 'demo-temizlik', name: 'Çöp / temizlik', accepts: true },
    { slug: 'demo-oneri', name: 'Öneri / teşekkür', accepts: true },
    // Shows the "wrong institution" redirect with a real, verified number (K-024).
    { slug: 'demo-elektrik', name: 'Elektrik arızası', accepts: false },
  ];
  for (const [i, c] of categories.entries()) {
    const cid = DEMO_IDS.categories[i];
    const data = {
      slug: c.slug,
      name: `${DEMO} ${c.name}`,
      description: `${DEMO} Örnek kategori; gerçek kategoriler belediyeyle belirlenecek.`,
      defaultUnitId: c.accepts ? DEMO_IDS.unitDesk : null,
      slaHours: 72,
      acceptsSubmissions: c.accepts,
      redirectAgency: c.accepts ? null : 'UEDAŞ',
      redirectPhone: c.accepts ? null : '186',
      redirectNote: c.accepts ? null : 'Elektrik arızaları belediyenin değil UEDAŞ’ın sorumluluğundadır.',
      sortOrder: i,
      active: true,
      source: c.accepts ? null : 'https://www.uedas.com.tr',
      sourceCheckedAt: c.accepts ? null : CONTACTS_CHECKED_AT,
    };
    await prisma.complaintCategory.upsert({ where: { id: cid }, create: { id: cid, ...data }, update: data });
  }

  const marketData = {
    name: `${DEMO} Örnek pazar yeri`,
    neighborhoodId: DEMO_IDS.neighborhoods[0],
    address: NOT_REAL_ADDRESS,
    description: `${DEMO} Gerçek pazar takvimi belediyeden alınacak (docs/VERI-KAYNAKLARI.md §2).`,
    active: true,
  };
  await prisma.market.upsert({ where: { id: DEMO_IDS.market }, create: { id: DEMO_IDS.market, ...marketData }, update: marketData });
  await prisma.marketSchedule.deleteMany({ where: { marketId: DEMO_IDS.market } });
  // Every day, so "Bugün pazar nerede?" always has something to show in a demo.
  await prisma.marketSchedule.createMany({
    data: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ marketId: DEMO_IDS.market, weekday, opensAtMinute: 480, closesAtMinute: 1080, activeFrom: today })),
  });

  const announcements = [
    {
      id: DEMO_IDS.announcements[0],
      title: `${DEMO} Uygulama tanıtımı`,
      body: `${DEMO} Bu bir tanıtım duyurusudur. Gerçek duyurular belediye panelinden girilir.`,
      type: 'ANNOUNCEMENT' as const,
    },
    {
      id: DEMO_IDS.announcements[1],
      title: `${DEMO} Örnek kesinti bildirimi`,
      body: `${DEMO} Kesinti duyurularının nasıl göründüğünü gösterir. Gerçek bir kesinti değildir.`,
      type: 'OUTAGE' as const,
    },
  ];
  for (const a of announcements) {
    const data = { title: a.title, body: a.body, type: a.type, publishStartAt: today, publishEndAt: null, targetNeighborhoodIds: [], deletedAt: null };
    await prisma.announcement.upsert({ where: { id: a.id }, create: { id: a.id, ...data }, update: data });
  }

  for (const c of VERIFIED_CONTACTS) {
    const data = { name: c.name, number: c.number, category: c.category, sortOrder: c.sortOrder, source: c.source, sourceCheckedAt: CONTACTS_CHECKED_AT };
    await prisma.emergencyContact.upsert({ where: { id: c.id }, create: { id: c.id, ...data }, update: data });
  }

  return {
    neighborhoods: DEMO_IDS.neighborhoods.length,
    units: units.length,
    services: services.length,
    slotsCreated,
    desks: deskCount,
    categories: categories.length,
    markets: 1,
    announcements: announcements.length,
    emergencyContacts: VERIFIED_CONTACTS.length,
  };
}

/** Where the seed may run. Production never; the database name must say "demo" (or test, for CI). */
export function assertDemoTarget(nodeEnv: string | undefined, databaseUrl: string): void {
  if (nodeEnv === 'production') throw new Error('refusing to seed demo data with NODE_ENV=production (CLAUDE.md §0.2)');
  const db = new URL(databaseUrl).pathname.replace(/^\//, '');
  if (!/(demo|test)/i.test(db)) throw new Error(`refusing to seed demo data into "${db}": the database name must contain "demo"`);
}

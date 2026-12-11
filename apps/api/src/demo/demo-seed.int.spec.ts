import { SlotGenerationService } from '../appointments/slot-generation.service';
import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { assertDemoTarget, DEMO, DEMO_IDS, seedDemo } from './demo-seed';
import request from 'supertest';

describe('assertDemoTarget', () => {
  it('refuses production and databases not named for demos', () => {
    expect(() => assertDemoTarget('production', 'postgresql://u:p@h/kestelim_demo')).toThrow(/production/);
    expect(() => assertDemoTarget('staging', 'postgresql://u:p@h/kestelim')).toThrow(/demo/);
    expect(() => assertDemoTarget('staging', 'postgresql://u:p@h/kestelim_demo')).not.toThrow();
  });
});

/** K-107: demo content is labelled, personless, idempotent and visible through the real API. */
describeDb('Demo seed on real PostgreSQL', () => {
  let db: TestDatabase;
  let t: TestApp;

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  const run = () => {
    const slots = t.app.get(SlotGenerationService);
    return seedDemo(db.prisma, { now: new Date(), generateSlots: (id) => slots.generateForService(id) });
  };

  it('creates labelled content only, no people and no pharmacies, and is idempotent', async () => {
    const first = await run();
    expect(first.slotsCreated).toBeGreaterThan(0);
    const counts = async () => ({
      users: await db.prisma.user.count(),
      pharmacies: await db.prisma.pharmacy.count(),
      duty: await db.prisma.pharmacyDutyDay.count(),
      units: await db.prisma.unit.count(),
      services: await db.prisma.service.count(),
      templates: await db.prisma.slotTemplate.count(),
      slots: await db.prisma.appointmentSlot.count(),
      desks: await db.prisma.libraryResource.count(),
      categories: await db.prisma.complaintCategory.count(),
      schedule: await db.prisma.marketSchedule.count(),
      announcements: await db.prisma.announcement.count(),
      contacts: await db.prisma.emergencyContact.count(),
      neighborhoods: await db.prisma.neighborhood.count(),
    });
    const before = await counts();
    expect(before).toMatchObject({ users: 0, pharmacies: 0, duty: 0, units: 2, services: 2, desks: 12, categories: 4, announcements: 2, contacts: 3, neighborhoods: 3 });

    const second = await run();
    expect(second.slotsCreated).toBe(0);
    expect(await counts()).toEqual(before);

    const labelled = [
      ...(await db.prisma.unit.findMany()).map((x) => x.name),
      ...(await db.prisma.service.findMany()).map((x) => x.name),
      ...(await db.prisma.libraryResource.findMany()).map((x) => x.name),
      ...(await db.prisma.complaintCategory.findMany()).map((x) => x.name),
      ...(await db.prisma.market.findMany()).flatMap((x) => [x.name, x.address]),
      ...(await db.prisma.announcement.findMany()).flatMap((x) => [x.title, x.body]),
      ...(await db.prisma.neighborhood.findMany()).map((x) => x.name),
    ];
    for (const text of labelled) expect(text.startsWith(DEMO)).toBe(true);
    // The only unlabelled records are verified numbers, each with its source.
    for (const c of await db.prisma.emergencyContact.findMany()) {
      expect(['112', '185', '186']).toContain(c.number);
      expect(c.source).toMatch(/^https:\/\//);
    }
  });

  it('is what the app and panel actually show', async () => {
    const http = () => request(t.app.getHttpServer());
    const units = await http().get('/api/v1/units').expect(200);
    expect(JSON.stringify(units.body)).toContain(`${DEMO} Örnek Müdürlük`);
    const slots = await http().get(`/api/v1/services/${DEMO_IDS.serviceA}/slots`).expect(200);
    expect((slots.body as unknown[]).length).toBeGreaterThan(0);
    const today = await http().get('/api/v1/markets/today').expect(200);
    expect(JSON.stringify(today.body)).toContain(`${DEMO} Örnek pazar yeri`);
    const cats = await http().get('/api/v1/complaint-categories').expect(200);
    expect(JSON.stringify(cats.body)).toContain('UEDAŞ');
  });
});

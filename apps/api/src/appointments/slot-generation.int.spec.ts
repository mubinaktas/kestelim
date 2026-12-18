import { createDbTestApp, TestApp } from '../testing/app';
import { createTestDatabase, describeDb, TestDatabase } from '../testing/db';
import { addDays, localDateOf, localInstant } from './local-time';
import { SlotGenerationService } from './slot-generation.service';

/**
 * The nightly slot generation job (CLAUDE.md §6.3 "haftalık şablon → N hafta ilerisi"): which services it covers,
 * that it respects closures and the booking horizon, and that running it again creates nothing twice (K-129).
 */
describeDb('Slot generation job on real PostgreSQL', () => {
  let db: TestDatabase;
  let t: TestApp;
  let gen: SlotGenerationService;
  const today = () => localDateOf(new Date());

  /** One template per weekday, 09:00–10:00 in 20-minute slots (3 a day), active from today. */
  async function serviceWithTemplates(unitId: string, over: { active?: boolean; requiresAppointment?: boolean; bookAheadDays?: number } = {}) {
    const s = await db.prisma.service.create({
      data: {
        unitId,
        name: `[ÖRNEK] Hizmet ${Math.random().toString(36).slice(2, 8)}`,
        durationMinutes: 20,
        active: over.active ?? true,
        requiresAppointment: over.requiresAppointment ?? true,
        bookingRules: { bookAheadDays: over.bookAheadDays ?? 7 },
      },
    });
    await db.prisma.slotTemplate.createMany({
      data: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
        serviceId: s.id,
        weekday,
        startMinute: 540,
        endMinute: 600,
        slotMinutes: 20,
        capacity: 2,
        activeFrom: new Date(`${today()}T00:00:00Z`),
      })),
    });
    return s.id;
  }

  beforeAll(async () => {
    db = await createTestDatabase();
    t = await createDbTestApp(db.url);
    gen = t.app.get(SlotGenerationService);
  }, 90_000);

  afterAll(async () => {
    await t?.app.close();
    await db?.drop();
  });

  it('covers active, bookable services of active units only; idempotent; honours closures and the horizon', async () => {
    const unit = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Açık birim' } })).id;
    const closedUnit = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Kapalı birim', active: false } })).id;
    const live = await serviceWithTemplates(unit, { bookAheadDays: 7 });
    const inactive = await serviceWithTemplates(unit, { active: false });
    const walkIn = await serviceWithTemplates(unit, { requiresAppointment: false });
    const inClosedUnit = await serviceWithTemplates(closedUnit);
    const noTemplates = (await db.prisma.service.create({ data: { unitId: unit, name: '[ÖRNEK] Şablonsuz', durationMinutes: 20 } })).id;

    // Closure: the whole of tomorrow for this service only.
    const tomorrow = addDays(today(), 1);
    await db.prisma.slotException.create({
      data: { unitId: unit, serviceId: live, startsAt: localInstant(tomorrow), endsAt: localInstant(addDays(tomorrow, 1)), reason: '[ÖRNEK] Bakım' },
    });

    const first = await gen.generateAll();
    expect(first).toBeGreaterThan(0);
    const slots = await db.prisma.appointmentSlot.findMany({ where: { serviceId: live }, orderBy: { startsAt: 'asc' } });
    expect(first).toBe(slots.length); // nothing generated for the other services

    for (const id of [inactive, walkIn, inClosedUnit, noTemplates]) {
      expect(await db.prisma.appointmentSlot.count({ where: { serviceId: id } })).toBe(0);
    }
    // Horizon: today … today+7 (8 days) minus tomorrow's closure, 3 slots a day; today's past slots may already be gone.
    const days = new Set(slots.map((s) => localDateOf(s.startsAt)));
    expect(days.has(tomorrow)).toBe(false);
    expect(days.has(addDays(today(), 7))).toBe(true);
    expect(days.has(addDays(today(), 8))).toBe(false);
    for (const d of [addDays(today(), 2), addDays(today(), 7)]) {
      expect(slots.filter((s) => localDateOf(s.startsAt) === d)).toHaveLength(3);
    }
    expect(slots.every((s) => s.capacity === 2 && s.bookedCount === 0)).toBe(true);

    // Second run (the job runs every night, and on more than one API copy): no duplicates.
    expect(await gen.generateAll()).toBe(0);
    expect(await db.prisma.appointmentSlot.count({ where: { serviceId: live } })).toBe(slots.length);

    // A unit-wide closure (serviceId null) is honoured too.
    const inThree = addDays(today(), 3);
    const other = await serviceWithTemplates(unit, { bookAheadDays: 5 });
    await db.prisma.slotException.create({
      data: { unitId: unit, serviceId: null, startsAt: localInstant(inThree, 540), endsAt: localInstant(inThree, 600), reason: '[ÖRNEK] Toplantı' },
    });
    await gen.generateForService(other);
    const otherDays = (await db.prisma.appointmentSlot.findMany({ where: { serviceId: other } })).map((s) => localDateOf(s.startsAt));
    expect(otherDays).not.toContain(inThree);
    expect(otherDays).toContain(addDays(today(), 5));
  });

  it('an explicit number of days overrides the horizon; unknown service creates nothing', async () => {
    const unit = (await db.prisma.unit.create({ data: { name: '[ÖRNEK] Gün sayısı' } })).id;
    const s = await serviceWithTemplates(unit, { bookAheadDays: 3 });
    await gen.generateForService(s, 14);
    const last = await db.prisma.appointmentSlot.findFirstOrThrow({ where: { serviceId: s }, orderBy: { startsAt: 'desc' } });
    expect(localDateOf(last.startsAt)).toBe(addDays(today(), 14));
    expect(await gen.generateForService('0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b')).toBe(0);
  });
});

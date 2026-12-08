import type { PrismaService } from '../../prisma/prisma.service';
import { createTestDatabase, describeDb, type TestDatabase } from '../../testing/db';
import { truncate } from '../../testing/truncate';
import { PrismaMarketRepository } from './prisma-market.repository';

const day = (d: string) => new Date(`${d}T00:00:00.000Z`);

describeDb('PrismaMarketRepository (PostgreSQL)', () => {
  let db: TestDatabase;
  let prisma: PrismaService;
  let repo: PrismaMarketRepository;

  beforeAll(async () => {
    db = await createTestDatabase();
    prisma = db.prisma as unknown as PrismaService;
    repo = new PrismaMarketRepository(prisma);
  }, 60_000);

  afterAll(() => db?.drop());

  beforeEach(async () => {
    await truncate(prisma, ['markets', 'neighborhoods']);
  });

  async function market(name: string, active = true) {
    const hood = await prisma.neighborhood.create({ data: { name: `[ÖRNEK] ${name} Mah.` } });
    return prisma.market.create({
      data: { name: `[ÖRNEK] ${name}`, address: '[ÖRNEK] adres', neighborhoodId: hood.id, active },
    });
  }

  it('reports no schedule until a rule exists for an active market', async () => {
    expect(await repo.hasAnySchedule()).toBe(false);
    const m = await market('Pasif', false);
    await prisma.marketSchedule.create({
      data: { marketId: m.id, weekday: 2, opensAtMinute: 480, closesAtMinute: 1080, activeFrom: day('2026-01-01') },
    });
    expect(await repo.hasAnySchedule()).toBe(false);

    const a = await market('Aktif');
    await prisma.marketSchedule.create({
      data: { marketId: a.id, weekday: 2, opensAtMinute: 480, closesAtMinute: 1080, activeFrom: day('2026-01-01') },
    });
    expect(await repo.hasAnySchedule()).toBe(true);
  });

  it('maps DATE columns to YYYY-MM-DD and keeps only rules and exceptions in range', async () => {
    const m = await market('Çarşamba');
    await prisma.marketSchedule.createMany({
      data: [
        { marketId: m.id, weekday: 2, opensAtMinute: 480, closesAtMinute: 1080, activeFrom: day('2026-01-01') },
        // ended before the range
        { marketId: m.id, weekday: 4, opensAtMinute: 480, closesAtMinute: 1080, activeFrom: day('2025-01-01'), activeTo: day('2026-11-30') },
        // starts after the range
        { marketId: m.id, weekday: 5, opensAtMinute: 480, closesAtMinute: 1080, activeFrom: day('2027-01-01') },
      ],
    });
    await prisma.marketScheduleException.createMany({
      data: [
        { marketId: m.id, date: day('2026-12-09'), type: 'MOVED', note: '[ÖRNEK] taşındı', movedAddress: '[ÖRNEK] yeni yer' },
        { marketId: m.id, date: day('2026-12-30'), type: 'CANCELLED', note: '[ÖRNEK] dışarıda' },
      ],
    });

    const [found] = await repo.findWithRules('2026-12-07', '2026-12-13');
    expect(found.market).toMatchObject({ id: m.id, neighborhoodName: '[ÖRNEK] Çarşamba Mah.' });
    expect(found.rules).toEqual([
      { weekday: 2, opensAtMinute: 480, closesAtMinute: 1080, activeFrom: '2026-01-01', activeTo: null },
    ]);
    expect(found.exceptions).toEqual([
      expect.objectContaining({ date: '2026-12-09', type: 'MOVED', movedAddress: '[ÖRNEK] yeni yer' }),
    ]);
  });

  it('includes a rule whose activeTo is the first day of the range (inclusive bounds)', async () => {
    const m = await market('Sınır');
    await prisma.marketSchedule.create({
      data: {
        marketId: m.id,
        weekday: 0,
        opensAtMinute: 480,
        closesAtMinute: 1080,
        activeFrom: day('2026-12-13'),
        activeTo: day('2026-12-14'),
      },
    });
    expect(await repo.findWithRules('2026-12-14', '2026-12-20')).toHaveLength(1);
    expect(await repo.findWithRules('2026-12-07', '2026-12-13')).toHaveLength(1);
    expect(await repo.findWithRules('2026-12-15', '2026-12-21')).toHaveLength(0);
  });

  it('leaves out inactive markets and markets without rules', async () => {
    const off = await market('Kapalı', false);
    await prisma.marketSchedule.create({
      data: { marketId: off.id, weekday: 2, opensAtMinute: 480, closesAtMinute: 1080, activeFrom: day('2026-01-01') },
    });
    await market('Kuralsız');
    expect(await repo.findWithRules('2026-12-07', '2026-12-13')).toEqual([]);
  });
});

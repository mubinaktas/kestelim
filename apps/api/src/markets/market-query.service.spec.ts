import { ApiError } from '../common/api-error';
import { FakeClock } from '../auth/testing/in-memory-repositories';
import type { WeeklyRule } from './market-day';
import { MarketQueryService } from './market-query.service';
import { InMemoryMarketRepository } from './testing/in-memory-market.repository';

const everyWednesday: WeeklyRule = { weekday: 2, opensAtMinute: 480, closesAtMinute: 1080, activeFrom: '2026-01-01', activeTo: null };
const info = {
  name: '[ÖRNEK] Çarşamba Pazarı',
  neighborhoodName: null,
  address: '[ÖRNEK] adres',
  lat: null,
  lng: null,
  description: null,
  transportInfo: null,
};

describe('MarketQueryService', () => {
  it('says the schedule is not configured yet instead of "no market today"', async () => {
    const service = new MarketQueryService(new InMemoryMarketRepository(), new FakeClock(new Date('2026-12-09T07:00:00Z')));
    await expect(service.today()).resolves.toMatchObject({ date: '2026-12-09', configured: false, markets: [] });
  });

  it('uses the Istanbul calendar day: 22:30 UTC Tuesday is already Wednesday in Kestel', async () => {
    const repo = new InMemoryMarketRepository();
    repo.add(info, [everyWednesday]);
    const service = new MarketQueryService(repo, new FakeClock(new Date('2026-12-08T22:30:00Z')));
    const today = await service.today();
    expect(today.date).toBe('2026-12-09');
    expect(today.markets).toHaveLength(1);
    expect(today.markets[0].openNow).toBe(false); // 01:30 local, opens at 08:00
  });

  it('marks a market open now during its hours', async () => {
    const repo = new InMemoryMarketRepository();
    repo.add(info, [everyWednesday]);
    const service = new MarketQueryService(repo, new FakeClock(new Date('2026-12-09T09:00:00Z')));
    expect((await service.today()).markets[0].openNow).toBe(true);
  });

  it('ignores markets switched off in the panel', async () => {
    const repo = new InMemoryMarketRepository();
    repo.add(info, [everyWednesday], [], false);
    const service = new MarketQueryService(repo, new FakeClock(new Date('2026-12-09T09:00:00Z')));
    await expect(service.today()).resolves.toMatchObject({ configured: false, markets: [] });
  });

  it('returns one entry per day for a week by default', async () => {
    const repo = new InMemoryMarketRepository();
    repo.add(info, [everyWednesday]);
    const service = new MarketQueryService(repo, new FakeClock(new Date('2026-12-07T09:00:00Z')));
    const week = await service.schedule();
    expect(week.from).toBe('2026-12-07');
    expect(week.to).toBe('2026-12-13');
    expect(week.days.map((d) => d.markets.length)).toEqual([0, 0, 1, 0, 0, 0, 0]);
    expect(week.days[2]).toMatchObject({ date: '2026-12-09', weekday: 2 });
  });

  it.each([
    ['2026-12-10', '2026-12-09'],
    ['2026-12-01', '2027-01-15'],
    ['2026-02-30', '2026-03-02'],
  ])('rejects the range %s → %s', async (from, to) => {
    const service = new MarketQueryService(new InMemoryMarketRepository(), new FakeClock());
    await expect(service.schedule(from, to)).rejects.toBeInstanceOf(ApiError);
  });
});

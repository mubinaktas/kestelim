import { FakeClock } from '../auth/testing/in-memory-repositories';
import { ApiError } from '../common/api-error';
import { parseTurkishDateTime } from '../common/istanbul-time';
import { PharmacyQueryService } from './pharmacy-query.service';
import { DutyRecord } from './sources/pharmacy-source';
import {
  InMemoryDataSourceRunRepository,
  InMemoryPharmacyRepository,
  StubPharmacySource,
} from './testing/in-memory-pharmacy.repositories';

const t = (s: string) => parseTurkishDateTime(s)!;

const shift = (name: string, from: string, to: string): DutyRecord => ({
  name,
  district: 'KESTEL',
  address: '[ÖRNEK] MAH.',
  addressNote: null,
  phones: ['0224 000 00 01'],
  lat: null,
  lng: null,
  startsAt: t(from),
  endsAt: t(to),
});

describe('PharmacyQueryService', () => {
  let clock: FakeClock;
  let pharmacies: InMemoryPharmacyRepository;
  let runs: InMemoryDataSourceRunRepository;
  let service: PharmacyQueryService;
  const source = new StubPharmacySource();

  async function scrapedAt(at: string, records: DutyRecord[]) {
    const run = await runs.start(source.id, t(at));
    await pharmacies.saveScrapedSnapshot({
      sourceId: source.id,
      fetchedAt: t(at),
      contentHash: 'h',
      shifts: records.map((record) => ({ officialSourceId: `${source.id}#${record.name}`, record })),
    });
    await runs.finish(run.id, { status: 'SUCCESS', finishedAt: t(at), recordCount: records.length, error: null });
  }

  beforeEach(() => {
    clock = new FakeClock(t('08.12.2026 00:30'));
    pharmacies = new InMemoryPharmacyRepository(clock);
    runs = new InMemoryDataSourceRunRepository();
    service = new PharmacyQueryService(pharmacies, runs, source, clock, {
      scraperEnabled: true,
      minTotalRecords: 5,
      staleAfterHours: 24,
    });
  });

  it('after midnight still lists the shift that started the evening before', async () => {
    await scrapedAt('07.12.2026 19:00', [
      shift('[ÖRNEK] GECE ECZANESİ', '07.12.2026 18:30', '08.12.2026 08:30'),
      shift('[ÖRNEK] YARIN ECZANESİ', '08.12.2026 18:30', '09.12.2026 08:30'),
    ]);
    const now = await service.listNow();

    expect(now.mode).toBe('now');
    expect(now.date).toBe('2026-12-08');
    expect(now.pharmacies.map((p) => p.name)).toEqual(['[ÖRNEK] GECE ECZANESİ']);
    expect(now.pharmacies[0].onDutyNow).toBe(true);
    expect(now.stale).toBe(false);
    expect(now.source).toEqual({ name: 'Örnek Kaynak', url: 'https://example.test/nobetci' });
  });

  it('lists a day by shift start and marks which shifts are on duty right now', async () => {
    await scrapedAt('07.12.2026 19:00', [
      shift('[ÖRNEK] GECE ECZANESİ', '07.12.2026 18:30', '08.12.2026 08:30'),
      shift('[ÖRNEK] YARIN ECZANESİ', '08.12.2026 18:30', '09.12.2026 08:30'),
    ]);
    const day7 = await service.listForDate('2026-12-07');
    const day8 = await service.listForDate('2026-12-08');

    expect(day7.pharmacies.map((p) => [p.name, p.onDutyNow])).toEqual([['[ÖRNEK] GECE ECZANESİ', true]]);
    expect(day8.pharmacies.map((p) => [p.name, p.onDutyNow])).toEqual([['[ÖRNEK] YARIN ECZANESİ', false]]);
  });

  it('flags data older than 24 hours as possibly out of date', async () => {
    await scrapedAt('07.12.2026 00:00', [shift('[ÖRNEK] A ECZANESİ', '07.12.2026 18:30', '08.12.2026 08:30')]);
    const listing = await service.listNow();
    expect(listing.dataUpdatedAt?.toISOString()).toBe(t('07.12.2026 00:00').toISOString());
    expect(listing.stale).toBe(true);
    expect(listing.pharmacies).toHaveLength(1);
  });

  it('is stale when nothing was ever loaded', async () => {
    await expect(service.listNow()).resolves.toMatchObject({ dataUpdatedAt: null, stale: true, pharmacies: [] });
  });

  it('counts a manual entry by staff as fresh data (scraper may be off without permission)', async () => {
    pharmacies.addManualShift(
      { name: '[ÖRNEK] ELLE ECZANESİ', address: '[ÖRNEK]', addressNote: null, phones: [], lat: null, lng: null },
      t('07.12.2026 18:30'),
      t('08.12.2026 08:30'),
    );
    const listing = await service.listNow();
    expect(listing.stale).toBe(false);
    expect(listing.pharmacies.map((p) => p.name)).toEqual(['[ÖRNEK] ELLE ECZANESİ']);
  });

  it('rejects an impossible date and an unknown pharmacy', async () => {
    await expect(service.listForDate('2026-02-30')).rejects.toBeInstanceOf(ApiError);
    await expect(service.getPharmacy('00000000-0000-7000-8000-000000000000')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});

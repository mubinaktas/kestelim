import { FakeClock } from '../auth/testing/in-memory-repositories';
import { AlertNotifier, OpsAlert } from '../common/alert-notifier';
import { parseTurkishDateTime } from '../common/istanbul-time';
import { PharmacyIngestionService } from './pharmacy-ingestion.service';
import { PharmacyConfig } from './pharmacy.config';
import { DutyRecord, DutySnapshot } from './sources/pharmacy-source';
import {
  InMemoryDataSourceRunRepository,
  InMemoryPharmacyRepository,
  StubPharmacySource,
} from './testing/in-memory-pharmacy.repositories';

class RecordingAlerts extends AlertNotifier {
  readonly sent: OpsAlert[] = [];
  notify(alert: OpsAlert): Promise<void> {
    this.sent.push(alert);
    return Promise.resolve();
  }
}

const t = (s: string) => parseTurkishDateTime(s)!;

function record(name: string, overrides: Partial<DutyRecord> = {}): DutyRecord {
  return {
    name,
    district: 'KESTEL',
    address: '[ÖRNEK] MAH. 1.SOK. NO:1',
    addressNote: null,
    phones: ['0224 000 00 01'],
    lat: 40.19,
    lng: 29.21,
    startsAt: t('07.12.2026 18:30'),
    endsAt: t('08.12.2026 08:30'),
    ...overrides,
  };
}

function snapshot(records: DutyRecord[], extra: Partial<DutySnapshot> = {}): DutySnapshot {
  return {
    sourceId: 'stub-source',
    fetchedAt: t('07.12.2026 20:00'),
    contentHash: 'a'.repeat(64),
    records,
    totalRecordCount: 30,
    issues: [],
    ...extra,
  };
}

describe('PharmacyIngestionService', () => {
  let clock: FakeClock;
  let source: StubPharmacySource;
  let pharmacies: InMemoryPharmacyRepository;
  let runs: InMemoryDataSourceRunRepository;
  let alerts: RecordingAlerts;
  let config: PharmacyConfig;
  let service: PharmacyIngestionService;

  beforeEach(() => {
    clock = new FakeClock(t('07.12.2026 20:00'));
    source = new StubPharmacySource();
    pharmacies = new InMemoryPharmacyRepository(clock);
    runs = new InMemoryDataSourceRunRepository();
    alerts = new RecordingAlerts();
    config = { scraperEnabled: true, minTotalRecords: 5, staleAfterHours: 24 };
    service = new PharmacyIngestionService(source, pharmacies, runs, alerts, clock, config);
  });

  it('does nothing while the scraper is disabled (no permission yet)', async () => {
    config.scraperEnabled = false;
    await expect(service.run()).resolves.toMatchObject({ status: 'DISABLED', runId: null });
    expect(runs.rows).toHaveLength(0);
  });

  it('saves a valid snapshot and records a successful run', async () => {
    source.next = () => Promise.resolve(snapshot([record('[ÖRNEK] B ECZANESİ'), record('[ÖRNEK] C ECZANESİ')]));
    const outcome = await service.run();

    expect(outcome).toMatchObject({ status: 'SUCCESS', recordCount: 2, error: null });
    expect(pharmacies.shifts).toHaveLength(2);
    expect(pharmacies.shifts[0]).toMatchObject({ source: 'SCRAPER', date: '2026-12-07', sourceHash: 'a'.repeat(64) });
    expect(runs.rows[0]).toMatchObject({ status: 'SUCCESS', recordCount: 2 });
    expect(alerts.sent).toHaveLength(0);
  });

  it('is idempotent: the same snapshot twice keeps one shift per pharmacy', async () => {
    source.next = () => Promise.resolve(snapshot([record('[ÖRNEK] B ECZANESİ')]));
    await service.run();
    await service.run();
    expect(pharmacies.pharmacies).toHaveLength(1);
    expect(pharmacies.shifts).toHaveLength(1);
  });

  it('removes a scraped shift the source no longer lists for that day', async () => {
    source.next = () => Promise.resolve(snapshot([record('[ÖRNEK] B ECZANESİ'), record('[ÖRNEK] C ECZANESİ')]));
    await service.run();
    source.next = () => Promise.resolve(snapshot([record('[ÖRNEK] B ECZANESİ')]));
    await service.run();
    const names = pharmacies.shifts.map((s) => pharmacies.pharmacies.find((p) => p.id === s.pharmacyId)!.name);
    expect(names).toEqual(['[ÖRNEK] B ECZANESİ']);
  });

  it('never overwrites a shift staff entered by hand', async () => {
    const manual = pharmacies.addManualShift(
      { name: '[ÖRNEK] B ECZANESİ', address: 'elle girildi', addressNote: null, phones: [], lat: null, lng: null },
      t('07.12.2026 18:30'),
      t('08.12.2026 09:00'),
    );
    manual.officialSourceId = 'stub-source#KESTEL#[ÖRNEK] B ECZANESİ';
    source.next = () => Promise.resolve(snapshot([record('[ÖRNEK] B ECZANESİ')]));

    await expect(service.run()).resolves.toMatchObject({ status: 'SUCCESS' });
    expect(pharmacies.shifts).toHaveLength(1);
    expect(pharmacies.shifts[0]).toMatchObject({ source: 'MANUAL', endsAt: t('08.12.2026 09:00') });
  });

  describe('keeps the previous data and alerts when the source cannot be trusted', () => {
    beforeEach(async () => {
      source.next = () => Promise.resolve(snapshot([record('[ÖRNEK] B ECZANESİ')]));
      await service.run();
      clock.advanceSeconds(6 * 3600);
    });

    const expectOldDataKept = () => {
      expect(pharmacies.shifts).toHaveLength(1);
      expect(pharmacies.pharmacies[0].name).toBe('[ÖRNEK] B ECZANESİ');
    };

    it('when the site is down', async () => {
      source.next = () => Promise.reject(new Error('unexpected HTTP status 503'));
      await expect(service.run()).resolves.toMatchObject({ status: 'FAILED', error: 'unexpected HTTP status 503' });
      expectOldDataKept();
      expect(runs.rows[1]).toMatchObject({ status: 'FAILED', recordCount: null });
      expect(alerts.sent).toEqual([expect.objectContaining({ origin: 'pharmacy-ingestion' })]);
      expect(alerts.sent[0].detail).toContain('Önceki veri korunuyor');
    });

    it('when the page suddenly lists almost nothing (layout change)', async () => {
      source.next = () => Promise.resolve(snapshot([], { totalRecordCount: 0 }));
      await expect(service.run()).resolves.toMatchObject({ status: 'FAILED' });
      expectOldDataKept();
      expect(alerts.sent).toHaveLength(1);
    });

    it('when a record that may be in Kestel cannot be read', async () => {
      source.next = () =>
        Promise.resolve(
          snapshot([record('[ÖRNEK] C ECZANESİ')], {
            issues: [{ index: 4, district: null, message: 'name/district header not found', affectsTarget: true }],
          }),
        );
      const outcome = await service.run();
      expect(outcome.status).toBe('FAILED');
      expect(outcome.error).toContain('header not found');
      expectOldDataKept();
    });
  });

  it('saves Kestel data but marks the run PARTIAL when only other districts had unreadable records', async () => {
    source.next = () =>
      Promise.resolve(
        snapshot([record('[ÖRNEK] B ECZANESİ')], {
          issues: [{ index: 3, district: 'OSMANGAZİ', message: 'duty time range missing', affectsTarget: false }],
        }),
      );
    await expect(service.run()).resolves.toMatchObject({ status: 'PARTIAL', recordCount: 1 });
    expect(pharmacies.shifts).toHaveLength(1);
    expect(runs.rows[0].error).toContain('other districts');
    expect(alerts.sent).toHaveLength(0);
  });
});

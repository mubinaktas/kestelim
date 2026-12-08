import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FakeClock } from '../../auth/testing/in-memory-repositories';
import { AlertNotifier, OpsAlert } from '../../common/alert-notifier';
import { InMemoryObjectStorage } from '../../storage/object-storage';
import { MAX_SCAN_ATTEMPTS, MediaProcessingService } from './media-processing.service';
import { InMemoryMediaScanRepository } from './media-scan.repository';
import { StubVirusScanner } from './virus-scanner';

class RecordingAlerts extends AlertNotifier {
  readonly alerts: OpsAlert[] = [];
  notify(alert: OpsAlert): Promise<void> {
    this.alerts.push(alert);
    return Promise.resolve();
  }
}

const jpg = readFileSync(join(__dirname, 'fixtures', 'with-gps.jpg'));
const webp = readFileSync(join(__dirname, 'fixtures', 'with-exif.webp'));

describe('MediaProcessingService (K-081)', () => {
  let repo: InMemoryMediaScanRepository;
  let storage: InMemoryObjectStorage;
  let alerts: RecordingAlerts;
  const clock = new FakeClock(new Date('2026-12-08T10:00:00Z'));

  const service = (scanner: StubVirusScanner) => new MediaProcessingService(repo, storage, scanner, alerts, clock);

  async function photo(id: string, body = jpg, mime = 'image/jpeg') {
    const fileKey = `complaints/c1/${id}.jpg`;
    await storage.put(fileKey, body, mime);
    repo.add({ id, fileKey, mime });
  }

  beforeEach(() => {
    repo = new InMemoryMediaScanRepository();
    storage = new InMemoryObjectStorage();
    alerts = new RecordingAlerts();
  });

  it('scans, marks CLEAN and stores a JPEG thumbnail next to the photo', async () => {
    await photo('m1');
    const scanner = new StubVirusScanner();
    expect(await service(scanner).sweep()).toEqual({ clean: 1, infected: 0, unscanned: 0, retried: 0, failed: 0 });
    expect(scanner.scanned).toEqual([jpg.length]);
    expect(repo.rows[0]).toMatchObject({ scanStatus: 'CLEAN', thumbKey: 'complaints/c1/m1.jpg.thumb.jpg', scanAttempts: 1 });
    expect(storage.objects.get('complaints/c1/m1.jpg.thumb.jpg')?.contentType).toBe('image/jpeg');
    expect(alerts.alerts).toEqual([]);
    // Nothing left to do on the next run.
    expect(await service(scanner).sweep()).toEqual({ clean: 0, infected: 0, unscanned: 0, retried: 0, failed: 0 });
  });

  it('without a scanner: UNSCANNED (never CLEAN), thumbnail still made, one alert per run', async () => {
    await photo('m1');
    await photo('m2');
    const none = new StubVirusScanner(false);
    expect(await service(none).sweep()).toMatchObject({ clean: 0, unscanned: 2 });
    expect(repo.rows.map((r) => r.scanStatus)).toEqual(['UNSCANNED', 'UNSCANNED']);
    expect(repo.rows[0].thumbKey).not.toBeNull();
    expect(none.scanned).toEqual([]);
    expect(alerts.alerts).toHaveLength(1);
    expect(alerts.alerts[0]).toMatchObject({ origin: 'complaint-media', title: 'Virüs taraması yapılamıyor' });

    // A scanner is configured later: UNSCANNED photos are scanned, the existing thumbnail is reused.
    const thumbBefore = repo.rows[0].thumbKey;
    const scanner = new StubVirusScanner();
    expect(await service(scanner).sweep()).toMatchObject({ clean: 2, unscanned: 0 });
    expect(repo.rows[0]).toMatchObject({ scanStatus: 'CLEAN', thumbKey: thumbBefore });
  });

  it('infected: file and thumbnail deleted, row INFECTED, operators alerted with the media id only', async () => {
    await photo('m1');
    await storage.put('complaints/c1/m1.jpg.thumb.jpg', Buffer.from('t'), 'image/jpeg');
    repo.rows[0].thumbKey = 'complaints/c1/m1.jpg.thumb.jpg';
    repo.rows[0].scanStatus = 'UNSCANNED';
    const scanner = new StubVirusScanner();
    scanner.verdict = { status: 'INFECTED', signature: 'Eicar-Test-Signature' };
    expect(await service(scanner).sweep()).toMatchObject({ infected: 1 });
    expect(repo.rows[0]).toMatchObject({ scanStatus: 'INFECTED', thumbKey: null });
    expect(storage.objects.size).toBe(0);
    expect(alerts.alerts[0].detail).toContain('media=m1');
    expect(alerts.alerts[0].detail).toContain('Eicar-Test-Signature');
  });

  it('scanner errors are retried, then FAILED with an alert; status is never CLEAN', async () => {
    await photo('m1');
    const scanner = new StubVirusScanner();
    scanner.verdict = new Error('clamd timeout');
    for (let i = 1; i < MAX_SCAN_ATTEMPTS; i++) {
      expect(await service(scanner).sweep()).toMatchObject({ retried: 1, failed: 0 });
      expect(repo.rows[0]).toMatchObject({ scanStatus: 'PENDING', scanAttempts: i });
    }
    expect(alerts.alerts).toEqual([]);
    expect(await service(scanner).sweep()).toMatchObject({ failed: 1 });
    expect(repo.rows[0]).toMatchObject({ scanStatus: 'FAILED', scanAttempts: MAX_SCAN_ATTEMPTS });
    expect(alerts.alerts[0].title).toBe('Fotoğraf işlenemedi');
    expect(await service(scanner).sweep()).toMatchObject({ failed: 0, retried: 0 });
  });

  it('a missing object counts as a failed try; one bad photo does not stop the batch', async () => {
    repo.add({ id: 'gone', fileKey: 'complaints/c1/gone.jpg', mime: 'image/jpeg' });
    await photo('ok');
    expect(await service(new StubVirusScanner()).sweep()).toMatchObject({ clean: 1, retried: 1 });
  });

  it('WebP photos are scanned but get no thumbnail', async () => {
    await photo('w1', webp, 'image/webp');
    await service(new StubVirusScanner()).sweep();
    expect(repo.rows[0]).toMatchObject({ scanStatus: 'CLEAN', thumbKey: null });
  });
});

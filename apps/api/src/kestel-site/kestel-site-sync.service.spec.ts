import { AlertNotifier, OpsAlert } from '../common/alert-notifier';
import { Clock } from '../common/clock';
import { InMemoryDataSourceRunRepository } from '../pharmacy/testing/in-memory-pharmacy.repositories';
import { DirectoryEntry, MuhtarRecord } from './kestel-site.parsers';
import { KestelSiteRepository } from './kestel-site.repository';
import { KestelSiteSource, SiteSnapshot } from './kestel-site.source';
import { KestelSiteSyncService, MIN_DIRECTORY_ENTRIES, MIN_MUHTARS } from './kestel-site-sync.service';

const now = new Date('2026-12-21T08:00:00Z');
const clock = { now: () => now };

const muhtars = (n: number): MuhtarRecord[] =>
  Array.from({ length: n }, (_, i) => ({ neighborhood: `[ÖRNEK] M${i}`, muhtarName: `[ÖRNEK] K${i}`, phone: null, detailUrl: 'https://www.kestel.bel.tr/x' }));
const entries = (n: number): DirectoryEntry[] =>
  Array.from({ length: n }, (_, i) => ({ name: `[ÖRNEK] Kurum ${i}`, phones: ['0224 000 00 00'] }));

class FakeSource extends KestelSiteSource {
  muhtarRecords = muhtars(MIN_MUHTARS);
  dirRecords = entries(MIN_DIRECTORY_ENTRIES);
  issues = 0;
  fail = false;
  private snap<T>(id: string, records: T[]): SiteSnapshot<T> {
    if (this.fail) throw new Error('HTTP 503');
    return { sourceId: id, fetchedAt: now, records, issues: Array.from({ length: this.issues }, (_, index) => ({ index, reason: 'x' })) };
  }
  fetchMuhtarliklar() { return Promise.resolve(this.snap('m', this.muhtarRecords)); }
  fetchPhoneDirectory() { return Promise.resolve(this.snap('d', this.dirRecords)); }
}

class FakeRepo extends KestelSiteRepository {
  savedMuhtars: MuhtarRecord[] = [];
  savedDir: DirectoryEntry[] = [];
  saveMuhtars(r: MuhtarRecord[]) { this.savedMuhtars = r; return Promise.resolve({ created: r.length, updated: 0, unchanged: 0 }); }
  saveDirectory(e: DirectoryEntry[]) { this.savedDir = e; return Promise.resolve({ created: e.length, updated: 0, unchanged: 0 }); }
}

class Alerts extends AlertNotifier {
  sent: OpsAlert[] = [];
  notify(a: OpsAlert) { this.sent.push(a); return Promise.resolve(); }
}

function setup() {
  const source = new FakeSource();
  const repo = new FakeRepo();
  const runs = new InMemoryDataSourceRunRepository();
  const alerts = new Alerts();
  return { source, repo, runs, alerts, service: new KestelSiteSyncService(source, repo, runs, alerts, clock) };
}

describe('KestelSiteSyncService', () => {
  it('saves both pages and records successful runs', async () => {
    const t = setup();
    expect(await t.service.run()).toEqual({ muhtars: 'SUCCESS', directory: 'SUCCESS' });
    expect(t.repo.savedMuhtars).toHaveLength(MIN_MUHTARS);
    expect(t.runs.rows.map((r) => r.status)).toEqual(['SUCCESS', 'SUCCESS']);
    expect(t.alerts.sent).toHaveLength(0);
  });

  it('marks PARTIAL when some cards were unreadable but enough are valid', async () => {
    const t = setup();
    t.source.issues = 2;
    expect((await t.service.run()).muhtars).toBe('PARTIAL');
    expect(t.repo.savedMuhtars).toHaveLength(MIN_MUHTARS);
  });

  it('keeps old data and alerts when too few records are valid (layout changed)', async () => {
    const t = setup();
    t.source.muhtarRecords = muhtars(3);
    const outcome = await t.service.run();
    expect(outcome.muhtars).toBe('FAILED');
    expect(outcome.directory).toBe('SUCCESS');
    expect(t.repo.savedMuhtars).toHaveLength(0);
    expect(t.alerts.sent).toHaveLength(1);
  });

  it('keeps old data and alerts when the site is down', async () => {
    const t = setup();
    t.source.fail = true;
    expect(await t.service.run()).toEqual({ muhtars: 'FAILED', directory: 'FAILED' });
    expect(t.repo.savedDir).toHaveLength(0);
    expect(t.runs.rows.every((r) => r.status === 'FAILED')).toBe(true);
    expect(t.alerts.sent).toHaveLength(2);
  });

  it('leaves muhtar rows of the phone directory to the muhtar page', async () => {
    const t = setup();
    t.source.dirRecords = [...entries(MIN_DIRECTORY_ENTRIES), { name: '[ÖRNEK] Mahalle Muhtarı', phones: ['0500 000 00 00'] }];
    await t.service.run();
    expect(t.repo.savedDir.some((e) => /muhtar/i.test(e.name))).toBe(false);
  });
});

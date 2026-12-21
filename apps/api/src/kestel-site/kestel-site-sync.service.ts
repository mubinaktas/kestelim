import { Injectable, Logger } from '@nestjs/common';
import { AlertNotifier } from '../common/alert-notifier';
import { Clock } from '../common/clock';
import { DataSourceRunRepository, FinishedRunStatus } from '../pharmacy/pharmacy.repositories';
import { KestelSiteRepository } from './kestel-site.repository';
import { KestelSiteSource, SiteSnapshot } from './kestel-site.source';

/** Fewer records than this means the page layout changed; the old data stays. */
export const MIN_MUHTARS = 20;
export const MIN_DIRECTORY_ENTRIES = 5;
export const MIN_NEWS = 5;
export const MIN_ANNOUNCEMENTS = 1;
const MAX_ERROR_LENGTH = 1000;

export interface SyncOutcome {
  muhtars: FinishedRunStatus;
  directory: FinishedRunStatus;
  news: FinishedRunStatus;
  announcements: FinishedRunStatus;
}

/**
 * Copies muhtar and institution-phone data from kestel.bel.tr. Each page is its own run: a run saves
 * a validated snapshot or changes nothing, records the result in data_source_runs and alerts
 * operators on failure (CLAUDE.md §6.5; docs/VERI-KAYNAKLARI.md §8).
 */
@Injectable()
export class KestelSiteSyncService {
  private readonly logger = new Logger(KestelSiteSyncService.name);

  constructor(
    private readonly source: KestelSiteSource,
    private readonly repo: KestelSiteRepository,
    private readonly runs: DataSourceRunRepository,
    private readonly alerts: AlertNotifier,
    private readonly clock: Clock,
  ) {}

  async run(): Promise<SyncOutcome> {
    const muhtars = await this.sync(
      'muhtarlar',
      MIN_MUHTARS,
      () => this.source.fetchMuhtarliklar(),
      (s) => this.repo.saveMuhtars(s.records, s.sourceId, s.fetchedAt),
    );
    // Entries that name a muhtar are already covered by the muhtar page; keep this list to institutions.
    const directory = await this.sync(
      'telefon rehberi',
      MIN_DIRECTORY_ENTRIES,
      () => this.source.fetchPhoneDirectory(),
      (s) => this.repo.saveDirectory(s.records.filter((e) => !/muhtar/i.test(e.name)), s.sourceId, s.fetchedAt),
    );
    const news = await this.sync(
      'haberler',
      MIN_NEWS,
      () => this.source.fetchNews(),
      (s) => this.repo.saveSiteItems('NEWS', s.records, s.sourceId, s.fetchedAt),
    );
    const announcements = await this.sync(
      'duyurular',
      MIN_ANNOUNCEMENTS,
      () => this.source.fetchAnnouncements(),
      (s) =>
        this.repo.saveSiteItems(
          'ANNOUNCEMENT',
          s.records.map((r) => ({ ...r, summary: null, imageUrl: null })),
          s.sourceId,
          s.fetchedAt,
        ),
    );
    return { muhtars, directory, news, announcements };
  }

  private async sync<T>(
    label: string,
    minRecords: number,
    fetch: () => Promise<SiteSnapshot<T>>,
    save: (s: SiteSnapshot<T>) => Promise<{ created: number; updated: number }>,
  ): Promise<FinishedRunStatus> {
    const startedAt = this.clock.now();
    let runId = '';
    let sourceId = `kestel.bel.tr (${label})`;
    try {
      const snap = await fetch();
      sourceId = snap.sourceId;
      runId = (await this.runs.start(sourceId, startedAt)).id;
      if (snap.records.length < minRecords) {
        throw new Error(
          `only ${snap.records.length} valid record(s) (${snap.issues.length} unreadable), expected at least ${minRecords}; the page layout may have changed`,
        );
      }
      const saved = await save(snap);
      const status: FinishedRunStatus = snap.issues.length > 0 ? 'PARTIAL' : 'SUCCESS';
      await this.runs.finish(runId, {
        status,
        finishedAt: this.clock.now(),
        recordCount: snap.records.length,
        error: snap.issues.length > 0 ? `${snap.issues.length} record(s) skipped` : null,
      });
      this.logger.log(`${sourceId}: ${status}, ${saved.created} new, ${saved.updated} changed`);
      return status;
    } catch (err) {
      const message = (err instanceof Error ? err.message : String(err)).slice(0, MAX_ERROR_LENGTH);
      if (!runId) runId = (await this.runs.start(sourceId, startedAt)).id;
      await this.runs.finish(runId, { status: 'FAILED', finishedAt: this.clock.now(), recordCount: null, error: message });
      await this.alerts.notify({
        origin: 'kestel-site-sync',
        title: `Kestel sitesi verisi güncellenemedi (${label})`,
        detail: `${message}. Önceki veri korunuyor.`,
      });
      return 'FAILED';
    }
  }
}

import { Inject, Injectable, Logger } from '@nestjs/common';
import { AlertNotifier } from '../common/alert-notifier';
import { Clock } from '../common/clock';
import { PHARMACY_CONFIG, PharmacyConfig } from './pharmacy.config';
import { DataSourceRunRepository, FinishedRunStatus, PharmacyRepository } from './pharmacy.repositories';
import { PharmacySource, SourceUnavailableError } from './sources/pharmacy-source';

export interface IngestionOutcome {
  status: FinishedRunStatus | 'DISABLED';
  runId: string | null;
  recordCount: number | null;
  error: string | null;
}

const MAX_ERROR_LENGTH = 1000;

/**
 * One scheduled read of the duty-pharmacy source. A run either saves a fully validated snapshot or
 * changes nothing: on any doubt the previous data stays, the run is recorded as FAILED and operators
 * are alerted (CLAUDE.md §6.5 "eski veriyi bozma, alarm üret").
 */
@Injectable()
export class PharmacyIngestionService {
  private readonly logger = new Logger(PharmacyIngestionService.name);

  constructor(
    private readonly source: PharmacySource,
    private readonly pharmacies: PharmacyRepository,
    private readonly runs: DataSourceRunRepository,
    private readonly alerts: AlertNotifier,
    private readonly clock: Clock,
    @Inject(PHARMACY_CONFIG) private readonly config: PharmacyConfig,
  ) {}

  async run(): Promise<IngestionOutcome> {
    if (!this.config.scraperEnabled) {
      return { status: 'DISABLED', runId: null, recordCount: null, error: null };
    }

    const run = await this.runs.start(this.source.id, this.clock.now());
    try {
      const snap = await this.source.fetchSnapshot();

      if (snap.totalRecordCount < this.config.minTotalRecords) {
        throw new SourceUnavailableError(
          `only ${snap.totalRecordCount} record(s) on the whole page, expected at least ${this.config.minTotalRecords}; the layout may have changed`,
        );
      }
      const blocking = snap.issues.filter((i) => i.affectsTarget);
      if (blocking.length > 0) {
        throw new SourceUnavailableError(
          `${blocking.length} record(s) that may belong to the target district could not be read: ` +
            blocking.map((i) => `#${i.index} ${i.message}`).join(' | '),
        );
      }

      const saved = await this.pharmacies.saveScrapedSnapshot({
        sourceId: snap.sourceId,
        fetchedAt: snap.fetchedAt,
        contentHash: snap.contentHash,
        shifts: snap.records.map((record) => ({
          officialSourceId: `${snap.sourceId}#${record.district}#${record.name}`,
          record,
        })),
      });

      const other = snap.issues.length;
      const status: FinishedRunStatus = other > 0 ? 'PARTIAL' : 'SUCCESS';
      const note = other > 0 ? `${other} record(s) in other districts skipped` : null;
      await this.runs.finish(run.id, {
        status,
        finishedAt: this.clock.now(),
        recordCount: snap.records.length,
        error: note,
      });
      this.logger.log(
        `${this.source.id}: ${status}, ${saved.shiftsWritten} shift(s) written, ${saved.shiftsKeptManual} manual kept, ${saved.shiftsRemoved} removed`,
      );
      return { status, runId: run.id, recordCount: snap.records.length, error: note };
    } catch (err) {
      const message = (err instanceof Error ? err.message : String(err)).slice(0, MAX_ERROR_LENGTH);
      await this.runs.finish(run.id, { status: 'FAILED', finishedAt: this.clock.now(), recordCount: null, error: message });
      await this.alerts.notify({
        origin: 'pharmacy-ingestion',
        title: `Nöbetçi eczane verisi güncellenemedi (${this.source.displayName})`,
        detail: `${message}. Önceki veri korunuyor; gerekirse panelden elle giriş yapın.`,
      });
      return { status: 'FAILED', runId: run.id, recordCount: null, error: message };
    }
  }
}

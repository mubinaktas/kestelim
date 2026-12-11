import { Injectable, Logger } from '@nestjs/common';
import { AlertNotifier } from '../../common/alert-notifier';
import { Clock } from '../../common/clock';
import { ObjectStorage } from '../../storage/object-storage';
import type { MediaScanStatus } from '../complaint.types';
import { MediaScanRepository, MediaScanTask } from './media-scan.repository';
import { makeThumbnail } from './thumbnail';
import { VirusScanner } from './virus-scanner';

/** Tries per photo before it is marked FAILED (scanner down for ~5 job runs). */
export const MAX_SCAN_ATTEMPTS = 5;
export const MEDIA_BATCH = 50;
const ORIGIN = 'complaint-media';

export interface MediaSweepResult {
  clean: number;
  infected: number;
  unscanned: number;
  retried: number;
  failed: number;
}

/**
 * Background processing of complaint photos (CLAUDE.md §10.2; docs/KARARLAR.md K-081): virus
 * scan with ClamAV and a JPEG thumbnail. Photos are already validated and metadata-free when
 * stored (K-046); this job adds what is too slow for the upload request.
 *
 * - No scanner configured → UNSCANNED (never CLEAN) and one alert per run; once a scanner is
 *   configured, UNSCANNED photos are scanned too.
 * - Infected → the file and its thumbnail are deleted from storage, the row stays INFECTED
 *   (hidden from citizens and staff views) and operators are alerted.
 * - Scanner or storage error → retried on later runs; after MAX_SCAN_ATTEMPTS → FAILED + alert.
 */
@Injectable()
export class MediaProcessingService {
  private readonly logger = new Logger(MediaProcessingService.name);

  constructor(
    private readonly repo: MediaScanRepository,
    private readonly storage: ObjectStorage,
    private readonly scanner: VirusScanner,
    private readonly alerts: AlertNotifier,
    private readonly clock: Clock,
  ) {}

  async sweep(): Promise<MediaSweepResult> {
    const statuses: MediaScanStatus[] = this.scanner.configured ? ['PENDING', 'UNSCANNED'] : ['PENDING'];
    const tasks = await this.repo.nextBatch(statuses, MAX_SCAN_ATTEMPTS, MEDIA_BATCH);
    const result: MediaSweepResult = { clean: 0, infected: 0, unscanned: 0, retried: 0, failed: 0 };
    for (const task of tasks) {
      await this.process(task, result);
    }
    if (result.unscanned > 0) {
      await this.alert(
        'Virüs taraması yapılamıyor',
        `${result.unscanned} fotoğraf taranmadan saklandı (UNSCANNED): CLAMAV_HOST ayarlı değil.`,
      );
    }
    if (tasks.length > 0) this.logger.log(`media sweep: ${JSON.stringify(result)}`);
    return result;
  }

  private async process(task: MediaScanTask, result: MediaSweepResult): Promise<void> {
    const now = this.clock.now();
    let data: Buffer;
    try {
      data = await this.storage.get(task.fileKey);
    } catch (err) {
      return this.failed(task, `storage read failed: ${message(err)}`, result);
    }

    let outcome: 'CLEAN' | 'UNSCANNED' = 'UNSCANNED';
    if (this.scanner.configured) {
      try {
        const verdict = await this.scanner.scan(data);
        if (verdict.status === 'INFECTED') {
          await this.quarantine(task);
          await this.repo.complete(task.id, 'INFECTED', null, now);
          result.infected += 1;
          await this.alert('Virüslü fotoğraf engellendi', `media=${task.id} imza=${verdict.signature}; dosya silindi.`);
          return;
        }
        outcome = 'CLEAN';
      } catch (err) {
        return this.failed(task, `scan failed: ${message(err)}`, result);
      }
    }

    const thumbKey = task.thumbKey ?? (await this.thumbnail(task, data));
    await this.repo.complete(task.id, outcome, thumbKey, now);
    if (outcome === 'CLEAN') result.clean += 1;
    else result.unscanned += 1;
  }

  /** A missing thumbnail is not an error: clients fall back to the full photo. */
  private async thumbnail(task: MediaScanTask, data: Buffer): Promise<string | null> {
    try {
      const thumb = makeThumbnail(data, task.mime);
      if (!thumb) return null;
      const key = `${task.fileKey}.thumb.jpg`;
      await this.storage.put(key, thumb.data, thumb.mime);
      return key;
    } catch (err) {
      this.logger.warn(`thumbnail failed for media=${task.id}: ${message(err)}`);
      return null;
    }
  }

  private async quarantine(task: MediaScanTask): Promise<void> {
    for (const key of [task.fileKey, task.thumbKey]) {
      if (key) await this.storage.delete(key).catch((err: unknown) => this.logger.error(`delete ${key} failed: ${message(err)}`));
    }
  }

  private async failed(task: MediaScanTask, reason: string, result: MediaSweepResult): Promise<void> {
    const final = task.scanAttempts + 1 >= MAX_SCAN_ATTEMPTS;
    await this.repo.fail(task.id, final, this.clock.now());
    this.logger.warn(`media=${task.id} attempt ${task.scanAttempts + 1}/${MAX_SCAN_ATTEMPTS}: ${reason}`);
    if (final) {
      result.failed += 1;
      await this.alert('Fotoğraf işlenemedi', `media=${task.id} ${MAX_SCAN_ATTEMPTS} denemede taranamadı (FAILED): ${reason}`);
    } else {
      result.retried += 1;
    }
  }

  private async alert(title: string, detail: string): Promise<void> {
    await this.alerts.notify({ origin: ORIGIN, title, detail }).catch(() => undefined);
  }
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

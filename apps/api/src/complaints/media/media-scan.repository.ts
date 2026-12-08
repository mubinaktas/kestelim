import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import type { MediaScanStatus } from '../complaint.types';

export interface MediaScanTask {
  id: string;
  fileKey: string;
  thumbKey: string | null;
  mime: string;
  scanAttempts: number;
}

export type ScanOutcome = 'CLEAN' | 'INFECTED' | 'UNSCANNED';

/** Bookkeeping of the background photo job (K-081). Abstract class doubles as the Nest DI token. */
export abstract class MediaScanRepository {
  /** Oldest first, only rows in `statuses` that have been tried fewer than `maxAttempts` times. */
  abstract nextBatch(statuses: readonly MediaScanStatus[], maxAttempts: number, limit: number): Promise<MediaScanTask[]>;
  abstract complete(id: string, outcome: ScanOutcome, thumbKey: string | null, at: Date): Promise<void>;
  /** One more failed try; `final` turns the row FAILED so it leaves the queue. */
  abstract fail(id: string, final: boolean, at: Date): Promise<void>;
}

@Injectable()
export class PrismaMediaScanRepository extends MediaScanRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  nextBatch(statuses: readonly MediaScanStatus[], maxAttempts: number, limit: number): Promise<MediaScanTask[]> {
    return this.prisma.complaintMedia.findMany({
      where: { scanStatus: { in: [...statuses] }, scanAttempts: { lt: maxAttempts } },
      select: { id: true, fileKey: true, thumbKey: true, mime: true, scanAttempts: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: limit,
    });
  }

  async complete(id: string, outcome: ScanOutcome, thumbKey: string | null, at: Date): Promise<void> {
    await this.prisma.complaintMedia.update({
      where: { id },
      data: { scanStatus: outcome, thumbKey, scannedAt: at, scanAttempts: { increment: 1 } },
    });
  }

  async fail(id: string, final: boolean, at: Date): Promise<void> {
    await this.prisma.complaintMedia.update({
      where: { id },
      data: { scanAttempts: { increment: 1 }, ...(final ? { scanStatus: 'FAILED', scannedAt: at } : {}) },
    });
  }
}

/** Test double over plain rows. */
export class InMemoryMediaScanRepository extends MediaScanRepository {
  readonly rows: (MediaScanTask & { scanStatus: MediaScanStatus; scannedAt: Date | null })[] = [];

  add(row: Partial<MediaScanTask> & { id: string; fileKey: string; mime: string; scanStatus?: MediaScanStatus }): void {
    this.rows.push({ thumbKey: null, scanAttempts: 0, scanStatus: 'PENDING', scannedAt: null, ...row });
  }

  nextBatch(statuses: readonly MediaScanStatus[], maxAttempts: number, limit: number): Promise<MediaScanTask[]> {
    return Promise.resolve(
      this.rows
        .filter((r) => statuses.includes(r.scanStatus) && r.scanAttempts < maxAttempts)
        .slice(0, limit)
        .map(({ id, fileKey, thumbKey, mime, scanAttempts }) => ({ id, fileKey, thumbKey, mime, scanAttempts })),
    );
  }

  complete(id: string, outcome: ScanOutcome, thumbKey: string | null, at: Date): Promise<void> {
    const r = this.rows.find((x) => x.id === id)!;
    Object.assign(r, { scanStatus: outcome, thumbKey, scannedAt: at, scanAttempts: r.scanAttempts + 1 });
    return Promise.resolve();
  }

  fail(id: string, final: boolean, at: Date): Promise<void> {
    const r = this.rows.find((x) => x.id === id)!;
    r.scanAttempts += 1;
    if (final) Object.assign(r, { scanStatus: 'FAILED', scannedAt: at });
    return Promise.resolve();
  }
}

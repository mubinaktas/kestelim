import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ObjectStorage } from './object-storage';

export interface MediaIntegrityReport {
  /** Per table: how many object keys the database references and how many of them are missing in storage. */
  tables: { table: string; referenced: number; missing: number }[];
  /** Up to `sampleSize` missing keys (keys carry no personal data, K-019) to look up in the bucket's versions/replica. */
  sample: string[];
  ok: boolean;
}

/**
 * After a database restore (or a storage incident): does every photo the database points to exist in object storage?
 * The database and the bucket are backed up separately (docs/YEDEK-TATBIKAT.md), so a restore can leave rows whose file
 * was written after the bucket copy, or files deleted (KVKK sweeps) after the database backup. Read-only.
 * Rows marked INFECTED are skipped: their files were deleted on purpose (K-081).
 */
@Injectable()
export class MediaIntegrityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: ObjectStorage,
  ) {}

  async check(opts: { concurrency?: number; sampleSize?: number } = {}): Promise<MediaIntegrityReport> {
    const concurrency = opts.concurrency ?? 16;
    const sampleSize = opts.sampleSize ?? 20;
    const sources: { table: string; keys: () => Promise<string[]> }[] = [
      {
        table: 'complaint_media',
        keys: async () =>
          (await this.prisma.complaintMedia.findMany({ where: { scanStatus: { not: 'INFECTED' } }, select: { fileKey: true, thumbKey: true } })).flatMap(
            (r) => [r.fileKey, r.thumbKey].filter((k): k is string => !!k),
          ),
      },
      {
        table: 'community_media',
        keys: async () =>
          (await this.prisma.communityMedia.findMany({ where: { scanStatus: { not: 'INFECTED' } }, select: { fileKey: true, thumbKey: true } })).flatMap(
            (r) => [r.fileKey, r.thumbKey].filter((k): k is string => !!k),
          ),
      },
      { table: 'gallery_photos', keys: async () => (await this.prisma.galleryPhoto.findMany({ select: { fileKey: true } })).map((r) => r.fileKey) },
    ];

    const tables: MediaIntegrityReport['tables'] = [];
    const sample: string[] = [];
    for (const s of sources) {
      const keys = await s.keys();
      let missing = 0;
      for (let i = 0; i < keys.length; i += concurrency) {
        const batch = keys.slice(i, i + concurrency);
        const found = await Promise.all(batch.map((k) => this.storage.exists(k)));
        found.forEach((ok, j) => {
          if (ok) return;
          missing += 1;
          if (sample.length < sampleSize) sample.push(batch[j]);
        });
      }
      tables.push({ table: s.table, referenced: keys.length, missing });
    }
    return { tables, sample, ok: tables.every((t) => t.missing === 0) };
  }
}

import { Injectable } from '@nestjs/common';
import type { MediaScanStatus } from '../complaints/complaint.types';
import { MediaScanRepository, MediaScanTask, ScanOutcome } from '../complaints/media/media-scan.repository';
import { PrismaService } from '../prisma/prisma.service';

/** Scan bookkeeping for community photos; same contract as the complaint one (K-081). */
@Injectable()
export class CommunityMediaScanRepository extends MediaScanRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  nextBatch(statuses: readonly MediaScanStatus[], maxAttempts: number, limit: number): Promise<MediaScanTask[]> {
    return this.prisma.communityMedia.findMany({
      where: { scanStatus: { in: [...statuses] }, scanAttempts: { lt: maxAttempts } },
      select: { id: true, fileKey: true, thumbKey: true, mime: true, scanAttempts: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: limit,
    });
  }

  async complete(id: string, outcome: ScanOutcome, thumbKey: string | null, at: Date): Promise<void> {
    await this.prisma.communityMedia.update({
      where: { id },
      data: { scanStatus: outcome, thumbKey, scannedAt: at, scanAttempts: { increment: 1 } },
    });
  }

  async fail(id: string, final: boolean, at: Date): Promise<void> {
    await this.prisma.communityMedia.update({
      where: { id },
      data: { scanAttempts: { increment: 1 }, ...(final ? { scanStatus: 'FAILED', scannedAt: at } : {}) },
    });
  }
}

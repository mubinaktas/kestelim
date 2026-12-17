import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ApiError } from '../common/api-error';
import { sanitizeImage, SanitizedImage, UnsupportedImageError } from '../complaints/media/image-sanitizer';
import { PrismaService } from '../prisma/prisma.service';
import { ObjectStorage } from '../storage/object-storage';

/** Raw upload limit (same as complaint photos, K-046). */
export const COMMUNITY_MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const SIGNED_URL_TTL_SECONDS = 600;

export type MediaOwner = { lostFoundPostId: string } | { contestEntryId: string };

export interface CommunityMediaView {
  id: string;
  mime: string;
  width: number | null;
  height: number | null;
  /** Short-lived link to the private object; null if storage is unavailable. */
  url: string | null;
  thumbUrl: string | null;
}

/**
 * Photos of community content (lost & found, photo contest). Same pipeline as complaint photos:
 * validated by bytes, metadata (EXIF/GPS) stripped before storing (CLAUDE.md §10.2), virus scan +
 * thumbnail in the background (K-081). Infected / failed-scan photos are never shown.
 */
@Injectable()
export class CommunityMediaService {
  private readonly logger = new Logger(CommunityMediaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: ObjectStorage,
  ) {}

  /** Validate by bytes and strip metadata; call before anything is written. */
  prepare(files: { buffer: Buffer }[] | undefined, max: number): SanitizedImage[] {
    if (!files?.length) return [];
    if (files.length > max) throw new ApiError('MEDIA_LIMIT_REACHED', HttpStatus.CONFLICT);
    return files.map((f) => {
      try {
        return sanitizeImage(f.buffer);
      } catch (err) {
        if (err instanceof UnsupportedImageError) throw new ApiError('MEDIA_TYPE_UNSUPPORTED', HttpStatus.UNSUPPORTED_MEDIA_TYPE);
        throw err;
      }
    });
  }

  /** Stores the images; on a storage failure the objects already written are removed again. */
  async attach(owner: MediaOwner, images: SanitizedImage[], uploadedBy: string): Promise<void> {
    const prefix = 'lostFoundPostId' in owner ? `lost-found/${owner.lostFoundPostId}` : `contest/${owner.contestEntryId}`;
    const written: string[] = [];
    try {
      for (const img of images) {
        const fileKey = `${prefix}/${randomUUID()}.${img.ext}`;
        await this.storage.put(fileKey, img.data, img.mime);
        written.push(fileKey);
        await this.prisma.communityMedia.create({
          data: { ...owner, fileKey, mime: img.mime, size: img.data.length, width: img.width, height: img.height, uploadedBy },
        });
      }
    } catch (err) {
      await Promise.all(written.map((k) => this.storage.delete(k).catch(() => undefined)));
      throw err;
    }
  }

  async count(owner: MediaOwner): Promise<number> {
    return this.prisma.communityMedia.count({ where: { ...owner, scanStatus: { not: 'INFECTED' } } });
  }

  async views(owner: MediaOwner): Promise<CommunityMediaView[]> {
    const rows = await this.prisma.communityMedia.findMany({
      where: { ...owner, scanStatus: { notIn: ['INFECTED', 'FAILED'] } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return this.toViews(rows);
  }

  /** First photo of many owners at once (lists). */
  async coverViews(owners: { lostFoundPostIds?: string[]; contestEntryIds?: string[] }): Promise<Map<string, CommunityMediaView>> {
    const or = [
      ...(owners.lostFoundPostIds?.length ? [{ lostFoundPostId: { in: owners.lostFoundPostIds } }] : []),
      ...(owners.contestEntryIds?.length ? [{ contestEntryId: { in: owners.contestEntryIds } }] : []),
    ];
    if (!or.length) return new Map();
    const rows = await this.prisma.communityMedia.findMany({
      where: { OR: or, scanStatus: { notIn: ['INFECTED', 'FAILED'] } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    const first = new Map<string, (typeof rows)[number]>();
    for (const r of rows) {
      const k = r.lostFoundPostId ?? r.contestEntryId!;
      if (!first.has(k)) first.set(k, r);
    }
    const views = await this.toViews([...first.values()]);
    return new Map([...first.keys()].map((k, i) => [k, views[i]]));
  }

  /** Removes stored objects and rows (account deletion, rejected content). */
  async purge(owner: MediaOwner): Promise<void> {
    const rows = await this.prisma.communityMedia.findMany({ where: owner });
    for (const r of rows) {
      for (const key of [r.fileKey, r.thumbKey]) {
        if (key) await this.storage.delete(key).catch((e: unknown) => this.logger.warn(`delete ${key} failed: ${String(e)}`));
      }
    }
    await this.prisma.communityMedia.deleteMany({ where: owner });
  }

  private toViews(rows: { id: string; mime: string; width: number | null; height: number | null; fileKey: string; thumbKey: string | null }[]): Promise<CommunityMediaView[]> {
    return Promise.all(
      rows.map(async (m) => ({
        id: m.id,
        mime: m.mime,
        width: m.width,
        height: m.height,
        url: await this.storage.signedUrl(m.fileKey, SIGNED_URL_TTL_SECONDS).catch(() => null),
        thumbUrl: m.thumbKey ? await this.storage.signedUrl(m.thumbKey, SIGNED_URL_TTL_SECONDS).catch(() => null) : null,
      })),
    );
  }
}

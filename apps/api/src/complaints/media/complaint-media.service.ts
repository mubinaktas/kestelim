import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ApiError } from '../../common/api-error';
import { ObjectStorage } from '../../storage/object-storage';
import { ComplaintRepository } from '../complaint.repositories';
import type { ComplaintMediaKind, ComplaintMediaRecord, EventAuthor } from '../complaint.types';
import { sanitizeImage, SanitizedImage, UnsupportedImageError } from './image-sanitizer';
import { isVideo, SanitizedVideo, sanitizeVideo } from './video-sanitizer';

/** Per complaint and kind (citizen photos; staff before / after photos) — CLAUDE.md §6.4. */
export const MAX_PHOTOS_PER_KIND = 5;
/** Raw upload limit enforced by multer before anything is read into the service. */
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const SIGNED_URL_TTL_SECONDS = 600;

export interface UploadedFile {
  buffer: Buffer;
}

export interface MediaView {
  id: string;
  kind: ComplaintMediaKind;
  mime: string;
  width: number | null;
  height: number | null;
  /** Short-lived link to the private object; null if storage is unavailable. */
  url: string | null;
  /** Small JPEG for lists (K-081); null until processed, for WebP, or if storage is unavailable. */
  thumbUrl: string | null;
  scanStatus: ComplaintMediaRecord['scanStatus'];
  createdAt: Date;
}

@Injectable()
export class ComplaintMediaService {
  private readonly logger = new Logger(ComplaintMediaService.name);

  constructor(
    private readonly repo: ComplaintRepository,
    private readonly storage: ObjectStorage,
  ) {}

  /** Validate by bytes and strip metadata; called before anything is written. */
  prepare(files: UploadedFile[] | undefined): SanitizedImage[] {
    if (!files?.length) return [];
    if (files.length > MAX_PHOTOS_PER_KIND) throw new ApiError('MEDIA_LIMIT_REACHED', HttpStatus.CONFLICT);
    return files.map((f) => {
      try {
        return sanitizeImage(f.buffer);
      } catch (err) {
        if (err instanceof UnsupportedImageError) {
          throw new ApiError('MEDIA_TYPE_UNSUPPORTED', HttpStatus.UNSUPPORTED_MEDIA_TYPE);
        }
        throw err;
      }
    });
  }

  /** A guest report (K-279) may carry short films beside its photos; both are cleaned of place and device data. */
  prepareWithVideo(files: UploadedFile[] | undefined): (SanitizedImage | SanitizedVideo)[] {
    if (!files?.length) return [];
    if (files.length > MAX_PHOTOS_PER_KIND) throw new ApiError('MEDIA_LIMIT_REACHED', HttpStatus.CONFLICT);
    return files.flatMap((f): (SanitizedImage | SanitizedVideo)[] => {
      if (!isVideo(f.buffer)) return this.prepare([f]);
      const film = sanitizeVideo(f.buffer);
      if (!film) throw new ApiError('MEDIA_TYPE_UNSUPPORTED', HttpStatus.UNSUPPORTED_MEDIA_TYPE);
      return [film];
    });
  }

  async attach(
    complaintId: string,
    images: (SanitizedImage | SanitizedVideo)[],
    kind: ComplaintMediaKind,
    uploadedBy: string | null,
    author: EventAuthor,
  ): Promise<ComplaintMediaRecord[]> {
    if (images.length === 0) return [];
    const existing = await this.repo.countMedia(complaintId, kind);
    if (existing + images.length > MAX_PHOTOS_PER_KIND) throw new ApiError('MEDIA_LIMIT_REACHED', HttpStatus.CONFLICT);

    const saved: ComplaintMediaRecord[] = [];
    for (const [i, img] of images.entries()) {
      const fileKey = `complaints/${complaintId}/${randomUUID()}.${img.ext}`;
      await this.storage.put(fileKey, img.data, img.mime);
      saved.push(
        await this.repo.addMedia(
          { complaintId, kind, fileKey, mime: img.mime, size: img.data.length, width: img.width, height: img.height, uploadedBy },
          // One timeline entry per upload batch, not per photo.
          i === images.length - 1
            ? { actorId: uploadedBy, type: 'MEDIA_ADDED', payload: { author, kind, count: images.length }, visibleToCitizen: true }
            : null,
        ),
      );
    }
    return saved;
  }

  async views(complaintId: string, kinds?: readonly ComplaintMediaKind[]): Promise<MediaView[]> {
    const media = (await this.repo.listMedia(complaintId)).filter((m) => !kinds || kinds.includes(m.kind));
    return Promise.all(
      media
        .filter((m) => m.scanStatus !== 'INFECTED')
        .map(async (m) => ({
          id: m.id,
          kind: m.kind,
          mime: m.mime,
          width: m.width,
          height: m.height,
          url: await this.storage.signedUrl(m.fileKey, SIGNED_URL_TTL_SECONDS).catch((err: unknown) => {
            this.logger.warn(`signed URL failed for media=${m.id}: ${err instanceof Error ? err.message : String(err)}`);
            return null;
          }),
          thumbUrl: m.thumbKey ? await this.storage.signedUrl(m.thumbKey, SIGNED_URL_TTL_SECONDS).catch(() => null) : null,
          scanStatus: m.scanStatus,
          createdAt: m.createdAt,
        })),
    );
  }
}

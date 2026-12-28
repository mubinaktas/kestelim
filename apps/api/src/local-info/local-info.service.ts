import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import {
  AnnouncementType,
  AnnouncementView,
  EmergencyContactView,
  LocalInfoRepository,
  PhotoLicense,
} from './local-info.repositories';

export const LOCAL_INFO_CONFIG = Symbol('LOCAL_INFO_CONFIG');

export interface LocalInfoConfig {
  /** Public base URL of the media bucket/CDN; photos have no URL until it is set. */
  mediaPublicBaseUrl: string | null;
}

/** Urgent kinds first: an emergency or outage must not sink below an event poster. */
const TYPE_PRIORITY: Record<AnnouncementType, number> = { EMERGENCY: 0, OUTAGE: 1, ANNOUNCEMENT: 2, EVENT: 3 };

export interface AnnouncementItem extends AnnouncementView {
  districtWide: boolean;
  /** False for an announcement whose publish window has ended (still readable by id). */
  active: boolean;
}

export interface AnnouncementPage {
  at: Date;
  total: number;
  items: AnnouncementItem[];
}

export interface Muhtar {
  name: string | null;
  phone: string | null;
  address: string | null;
}

export interface NeighborhoodItem {
  id: string;
  name: string;
  muhtar: Muhtar | null;
  lat: number | null;
  lng: number | null;
  source: string | null;
  sourceCheckedAt: Date | null;
}

export interface GalleryItem {
  id: string;
  title: string;
  locationName: string | null;
  /** Shown as the caption credit (CLAUDE.md §7). */
  photographer: string;
  license: PhotoLicense;
  licenseNote: string | null;
  sourceUrl: string | null;
  url: string | null;
}

const collator = new Intl.Collator('tr', { sensitivity: 'base', numeric: true });

export function sortAnnouncements(items: AnnouncementView[]): AnnouncementView[] {
  return [...items].sort(
    (a, b) =>
      TYPE_PRIORITY[a.type] - TYPE_PRIORITY[b.type] || b.publishStartAt.getTime() - a.publishStartAt.getTime(),
  );
}

export function isPublishedAt(a: Pick<AnnouncementView, 'publishStartAt' | 'publishEndAt'>, at: Date): boolean {
  const t = at.getTime();
  return a.publishStartAt.getTime() <= t && (a.publishEndAt === null || t < a.publishEndAt.getTime());
}

@Injectable()
export class LocalInfoService {
  constructor(
    private readonly repo: LocalInfoRepository,
    private readonly clock: Clock,
    @Inject(LOCAL_INFO_CONFIG) private readonly config: LocalInfoConfig,
  ) {}

  async announcements(opts: { neighborhoodId?: string; limit: number; offset: number }): Promise<AnnouncementPage> {
    const at = this.clock.now();
    if (opts.neighborhoodId && !(await this.repo.neighborhoodExists(opts.neighborhoodId))) {
      throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND, { fields: ['neighborhoodId'] });
    }
    const all = sortAnnouncements(await this.repo.findPublishedAnnouncements(at, opts.neighborhoodId));
    return {
      at,
      total: all.length,
      items: all.slice(opts.offset, opts.offset + opts.limit).map((a) => this.toItem(a, at)),
    };
  }

  async announcement(id: string): Promise<AnnouncementItem> {
    const at = this.clock.now();
    const found = await this.repo.findAnnouncement(id, at);
    if (!found) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return this.toItem(found, at);
  }

  async emergencyContacts(): Promise<EmergencyContactView[]> {
    const contacts = await this.repo.listEmergencyContacts();
    return [...contacts].sort((a, b) => a.sortOrder - b.sortOrder || collator.compare(a.name, b.name));
  }

  async neighborhoods(): Promise<NeighborhoodItem[]> {
    const rows = await this.repo.listNeighborhoods();
    return [...rows]
      .sort((a, b) => collator.compare(a.name, b.name))
      .map((n) => ({
        id: n.id,
        name: n.name,
        muhtar:
          n.muhtarName || n.muhtarPhone || n.muhtarAddress
            ? { name: n.muhtarName, phone: n.muhtarPhone, address: n.muhtarAddress, photoUrl: n.muhtarPhotoUrl }
            : null,
        lat: n.lat,
        lng: n.lng,
        source: n.source,
        sourceCheckedAt: n.sourceCheckedAt,
      }));
  }

  async gallery(): Promise<GalleryItem[]> {
    const base = this.config.mediaPublicBaseUrl?.replace(/\/+$/, '') ?? null;
    return (await this.repo.listGallery()).map((p) => ({
      id: p.id,
      title: p.title,
      locationName: p.locationName,
      photographer: p.photographer,
      license: p.license,
      licenseNote: p.licenseNote,
      sourceUrl: p.sourceUrl,
      url: base ? `${base}/${p.fileKey.split('/').map(encodeURIComponent).join('/')}` : null,
    }));
  }

  private toItem(a: AnnouncementView, at: Date): AnnouncementItem {
    return { ...a, districtWide: a.targetNeighborhoodIds.length === 0, active: isPublishedAt(a, at) };
  }
}

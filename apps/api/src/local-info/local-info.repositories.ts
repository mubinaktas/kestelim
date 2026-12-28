// Read models for the public "yerel bilgi" endpoints (CLAUDE.md §6.2, §6.7).
// Abstract class doubles as the Nest DI token; Prisma implementation in ./prisma, in-memory in ./testing.

export const ANNOUNCEMENT_TYPES = ['ANNOUNCEMENT', 'OUTAGE', 'EVENT', 'EMERGENCY'] as const;
export type AnnouncementType = (typeof ANNOUNCEMENT_TYPES)[number];

export interface AnnouncementView {
  id: string;
  title: string;
  body: string;
  imageUrl: string | null;
  type: AnnouncementType;
  publishStartAt: Date;
  publishEndAt: Date | null;
  /** Empty = whole district. */
  targetNeighborhoodIds: string[];
}

export interface EmergencyContactView {
  id: string;
  name: string;
  number: string;
  category: string;
  sortOrder: number;
  source: string | null;
  sourceCheckedAt: Date | null;
}

export interface NeighborhoodView {
  id: string;
  name: string;
  muhtarName: string | null;
  muhtarPhone: string | null;
  muhtarAddress: string | null;
  muhtarPhotoUrl: string | null;
  lat: number | null;
  lng: number | null;
  source: string | null;
  sourceCheckedAt: Date | null;
}

export type PhotoLicense = 'OWN_WORK' | 'MUNICIPALITY_PERMISSION' | 'CONTEST_CONSENT' | 'CC0' | 'CC_BY' | 'CC_BY_SA';

export interface GalleryPhotoView {
  id: string;
  fileKey: string;
  title: string;
  locationName: string | null;
  photographer: string;
  license: PhotoLicense;
  licenseNote: string | null;
  sourceUrl: string | null;
}

export abstract class LocalInfoRepository {
  /**
   * Announcements visible at `at`: not deleted, started, not yet ended. With a neighborhood, only
   * district-wide ones and those targeting it.
   */
  abstract findPublishedAnnouncements(at: Date, neighborhoodId?: string): Promise<AnnouncementView[]>;
  /** One announcement that has started and is not deleted (it may have ended: old push links still open). */
  abstract findAnnouncement(id: string, at: Date): Promise<AnnouncementView | null>;
  abstract listEmergencyContacts(): Promise<EmergencyContactView[]>;
  abstract listNeighborhoods(): Promise<NeighborhoodView[]>;
  abstract neighborhoodExists(id: string): Promise<boolean>;
  /** Active photos in display order. */
  abstract listGallery(): Promise<GalleryPhotoView[]>;
}

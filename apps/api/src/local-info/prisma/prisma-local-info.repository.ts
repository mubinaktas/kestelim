import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  AnnouncementView,
  EmergencyContactView,
  GalleryPhotoView,
  LocalInfoRepository,
  NeighborhoodView,
} from '../local-info.repositories';

const ANNOUNCEMENT_SELECT = {
  id: true,
  title: true,
  body: true,
  imageUrl: true,
  type: true,
  publishStartAt: true,
  publishEndAt: true,
  targetNeighborhoodIds: true,
} as const;

/** Safety cap: active announcements are a handful; the service sorts and pages them. */
const MAX_ACTIVE_ANNOUNCEMENTS = 500;

@Injectable()
export class PrismaLocalInfoRepository extends LocalInfoRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  findPublishedAnnouncements(at: Date, neighborhoodId?: string): Promise<AnnouncementView[]> {
    return this.prisma.announcement.findMany({
      where: {
        deletedAt: null,
        publishStartAt: { lte: at },
        AND: [
          { OR: [{ publishEndAt: null }, { publishEndAt: { gt: at } }] },
          ...(neighborhoodId
            ? [{ OR: [{ targetNeighborhoodIds: { isEmpty: true } }, { targetNeighborhoodIds: { has: neighborhoodId } }] }]
            : []),
        ],
      },
      select: ANNOUNCEMENT_SELECT,
      orderBy: { publishStartAt: 'desc' },
      take: MAX_ACTIVE_ANNOUNCEMENTS,
    });
  }

  findAnnouncement(id: string, at: Date): Promise<AnnouncementView | null> {
    return this.prisma.announcement.findFirst({
      where: { id, deletedAt: null, publishStartAt: { lte: at } },
      select: ANNOUNCEMENT_SELECT,
    });
  }

  listEmergencyContacts(): Promise<EmergencyContactView[]> {
    return this.prisma.emergencyContact.findMany({
      select: { id: true, name: true, number: true, category: true, sortOrder: true, source: true, sourceCheckedAt: true },
    });
  }

  listNeighborhoods(): Promise<NeighborhoodView[]> {
    return this.prisma.neighborhood.findMany({
      select: {
        id: true,
        name: true,
        muhtarName: true,
        muhtarPhone: true,
        muhtarAddress: true,
        muhtarPhotoUrl: true,
        lat: true,
        lng: true,
        source: true,
        sourceCheckedAt: true,
      },
    });
  }

  async neighborhoodExists(id: string): Promise<boolean> {
    return (await this.prisma.neighborhood.count({ where: { id } })) > 0;
  }

  listGallery(): Promise<GalleryPhotoView[]> {
    return this.prisma.galleryPhoto.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        fileKey: true,
        title: true,
        locationName: true,
        photographer: true,
        license: true,
        licenseNote: true,
        sourceUrl: true,
      },
    });
  }
}

import { randomUUID } from 'node:crypto';
import {
  AnnouncementView,
  EmergencyContactView,
  GalleryPhotoView,
  LocalInfoRepository,
  NeighborhoodView,
} from '../local-info.repositories';
import { isPublishedAt } from '../local-info.service';

/** Test double with the Prisma repository's filtering semantics. */
export class InMemoryLocalInfoRepository extends LocalInfoRepository {
  readonly announcements: Array<AnnouncementView & { deletedAt: Date | null }> = [];
  readonly contacts: EmergencyContactView[] = [];
  readonly neighborhoods: NeighborhoodView[] = [];
  readonly photos: Array<GalleryPhotoView & { active: boolean; sortOrder: number }> = [];

  addAnnouncement(a: Omit<AnnouncementView, 'id'> & { deletedAt?: Date | null }): AnnouncementView {
    const row = { id: randomUUID(), deletedAt: null, ...a };
    this.announcements.push(row);
    return row;
  }

  addNeighborhood(n: Partial<NeighborhoodView> & { name: string }): NeighborhoodView {
    const row: NeighborhoodView = {
      id: randomUUID(),
      muhtarName: null,
      muhtarPhone: null,
      muhtarAddress: null,
      muhtarPhotoUrl: null,
      lat: null,
      lng: null,
      source: null,
      sourceCheckedAt: null,
      ...n,
    };
    this.neighborhoods.push(row);
    return row;
  }

  findPublishedAnnouncements(at: Date, neighborhoodId?: string): Promise<AnnouncementView[]> {
    return Promise.resolve(
      this.announcements
        .filter((a) => a.deletedAt === null && isPublishedAt(a, at))
        .filter(
          (a) =>
            !neighborhoodId ||
            a.targetNeighborhoodIds.length === 0 ||
            a.targetNeighborhoodIds.includes(neighborhoodId),
        )
        .map(strip),
    );
  }

  findAnnouncement(id: string, at: Date): Promise<AnnouncementView | null> {
    const a = this.announcements.find((x) => x.id === id && x.deletedAt === null && x.publishStartAt <= at);
    return Promise.resolve(a ? strip(a) : null);
  }

  listEmergencyContacts(): Promise<EmergencyContactView[]> {
    return Promise.resolve([...this.contacts]);
  }

  listNeighborhoods(): Promise<NeighborhoodView[]> {
    return Promise.resolve([...this.neighborhoods]);
  }

  neighborhoodExists(id: string): Promise<boolean> {
    return Promise.resolve(this.neighborhoods.some((n) => n.id === id));
  }

  listGallery(): Promise<GalleryPhotoView[]> {
    return Promise.resolve(
      this.photos
        .filter((p) => p.active)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(({ active: _active, sortOrder: _sort, ...p }) => p),
    );
  }
}

function strip(a: AnnouncementView): AnnouncementView {
  return {
    id: a.id,
    title: a.title,
    body: a.body,
    imageUrl: a.imageUrl,
    type: a.type,
    publishStartAt: a.publishStartAt,
    publishEndAt: a.publishEndAt,
    targetNeighborhoodIds: [...a.targetNeighborhoodIds],
  };
}

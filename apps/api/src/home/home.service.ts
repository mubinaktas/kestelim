import { Injectable, Logger } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { istanbulDate } from '../common/istanbul-time';
import { AnnouncementPage, GalleryItem, LocalInfoService } from '../local-info/local-info.service';
import { MarketQueryService, MarketsToday } from '../markets/market-query.service';
import { DutyListing, PharmacyQueryService } from '../pharmacy/pharmacy-query.service';

export const HOME_ANNOUNCEMENT_LIMIT = 3;
export const HOME_GALLERY_LIMIT = 6;

export type HomeSection = 'markets' | 'pharmacies' | 'announcements' | 'gallery';

/**
 * Ana sayfa "Bugün" summary (CLAUDE.md §6.2) in one request, so a slow phone on a weak network
 * makes one round trip. A section that fails is null and named in `unavailable`; the rest still
 * render (§9: no dead ends). Nearest-pharmacy sorting happens on the phone: the user's location
 * never reaches the server for this (§10.1 data minimisation).
 */
export interface HomeSummary {
  at: Date;
  date: string;
  markets: MarketsToday | null;
  /** On duty right now; during the day (no shift running yet) the shifts that start today. */
  pharmacies: DutyListing | null;
  announcements: AnnouncementPage | null;
  gallery: GalleryItem[] | null;
  unavailable: HomeSection[];
}

@Injectable()
export class HomeService {
  private readonly logger = new Logger(HomeService.name);

  constructor(
    private readonly markets: MarketQueryService,
    private readonly pharmacies: PharmacyQueryService,
    private readonly info: LocalInfoService,
    private readonly clock: Clock,
  ) {}

  async summary(neighborhoodId?: string): Promise<HomeSummary> {
    const at = this.clock.now();
    const date = istanbulDate(at);

    const [markets, pharmacies, announcements, gallery] = await Promise.allSettled([
      this.markets.today(),
      this.dutyPharmacies(date),
      this.announcements(neighborhoodId),
      this.info.gallery().then((photos) => photos.slice(0, HOME_GALLERY_LIMIT)),
    ]);

    const unavailable: HomeSection[] = [];
    const value = <T>(section: HomeSection, r: PromiseSettledResult<T>): T | null => {
      if (r.status === 'fulfilled') return r.value;
      unavailable.push(section);
      this.logger.error(`home section ${section} failed: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`);
      return null;
    };

    return {
      at,
      date,
      markets: value('markets', markets),
      pharmacies: value('pharmacies', pharmacies),
      announcements: value('announcements', announcements),
      gallery: value('gallery', gallery),
      unavailable,
    };
  }

  private async dutyPharmacies(date: string): Promise<DutyListing> {
    const now = await this.pharmacies.listNow();
    return now.pharmacies.length > 0 ? now : this.pharmacies.listForDate(date);
  }

  private async announcements(neighborhoodId?: string): Promise<AnnouncementPage> {
    const page = { limit: HOME_ANNOUNCEMENT_LIMIT, offset: 0 };
    try {
      return await this.info.announcements({ ...page, neighborhoodId });
    } catch (e) {
      // A neighborhood id saved on the phone may no longer exist: fall back to the whole district.
      if (neighborhoodId && e instanceof ApiError && e.code === 'NOT_FOUND') return this.info.announcements(page);
      throw e;
    }
  }
}

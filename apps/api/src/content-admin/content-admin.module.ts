import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import {
  AnnouncementAdminController,
  EmergencyContactAdminController,
  GalleryAdminController,
  MarketAdminController,
  MarketScheduleAdminController,
  NeighborhoodAdminController,
} from './content-admin.controllers';
import { ContentAdminService } from './content-admin.service';
import { ContentCacheInvalidator, LoggingContentCacheInvalidator } from './content-cache';

/** Panel content management (CLAUDE.md §8.1; docs/KARARLAR.md K-080). */
@Module({
  controllers: [
    MarketAdminController,
    MarketScheduleAdminController,
    AnnouncementAdminController,
    EmergencyContactAdminController,
    NeighborhoodAdminController,
    GalleryAdminController,
  ],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: ContentCacheInvalidator, useClass: LoggingContentCacheInvalidator },
    ContentAdminService,
  ],
})
export class ContentAdminModule {}

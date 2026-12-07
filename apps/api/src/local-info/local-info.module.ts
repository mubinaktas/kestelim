import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock, SystemClock } from '../common/clock';
import type { Env } from '../config/env';
import {
  AnnouncementsController,
  EmergencyContactsController,
  GalleryController,
  NeighborhoodsController,
} from './local-info.controllers';
import { LocalInfoRepository } from './local-info.repositories';
import { LOCAL_INFO_CONFIG, LocalInfoConfig, LocalInfoService } from './local-info.service';
import { PrismaLocalInfoRepository } from './prisma/prisma-local-info.repository';

/** Announcements, emergency numbers, neighborhoods/muhtars and the landscape gallery. */
@Module({
  controllers: [AnnouncementsController, EmergencyContactsController, NeighborhoodsController, GalleryController],
  providers: [
    {
      provide: LOCAL_INFO_CONFIG,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): LocalInfoConfig => ({
        mediaPublicBaseUrl: config.get('MEDIA_PUBLIC_BASE_URL', { infer: true }) ?? null,
      }),
    },
    { provide: Clock, useClass: SystemClock },
    { provide: LocalInfoRepository, useClass: PrismaLocalInfoRepository },
    LocalInfoService,
  ],
  exports: [LocalInfoService],
})
export class LocalInfoModule {}

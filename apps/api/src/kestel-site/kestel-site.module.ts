import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AlertNotifier, LogAlertNotifier } from '../common/alert-notifier';
import { Clock, SystemClock } from '../common/clock';
import type { Env } from '../config/env';
import { DataSourceRunRepository } from '../pharmacy/pharmacy.repositories';
import { PrismaDataSourceRunRepository } from '../pharmacy/prisma/prisma-data-source-run.repository';
import { SiteItemsController } from './site-items.controller';
import { KestelSiteSyncService } from './kestel-site-sync.service';
import { KestelSiteRepository } from './kestel-site.repository';
import { HttpKestelSiteSource, KestelSiteSource } from './kestel-site.source';
import { PrismaKestelSiteRepository } from './prisma/prisma-kestel-site.repository';

@Module({
  controllers: [SiteItemsController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: AlertNotifier, useClass: LogAlertNotifier },
    {
      provide: KestelSiteSource,
      inject: [ConfigService, Clock],
      useFactory: (config: ConfigService<Env, true>, clock: Clock) =>
        new HttpKestelSiteSource(config.get('PHARMACY_SOURCE_USER_AGENT', { infer: true }), clock),
    },
    { provide: KestelSiteRepository, useClass: PrismaKestelSiteRepository },
    { provide: DataSourceRunRepository, useClass: PrismaDataSourceRunRepository },
    KestelSiteSyncService,
  ],
  exports: [KestelSiteSyncService],
})
export class KestelSiteModule {}

import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AlertNotifier, LogAlertNotifier } from '../common/alert-notifier';
import { Clock, SystemClock } from '../common/clock';
import type { Env } from '../config/env';
import { PharmacyAdminController } from './admin/pharmacy-admin.controller';
import { PharmacyAdminRepository } from './admin/pharmacy-admin.repository';
import { PharmacyAdminService } from './admin/pharmacy-admin.service';
import { PharmacyController } from './pharmacy.controller';
import { DEFAULT_MIN_TOTAL_RECORDS, PHARMACY_CONFIG, PharmacyConfig } from './pharmacy.config';
import { PharmacyIngestionService } from './pharmacy-ingestion.service';
import { PharmacyJobs } from './pharmacy.jobs';
import { PharmacyQueryService } from './pharmacy-query.service';
import { DataSourceRunRepository, PharmacyRepository } from './pharmacy.repositories';
import { PrismaDataSourceRunRepository } from './prisma/prisma-data-source-run.repository';
import { PrismaPharmacyRepository } from './prisma/prisma-pharmacy.repository';
import { PrismaPharmacyAdminRepository } from './prisma/prisma-pharmacy-admin.repository';
import { BeoPharmacySource } from './sources/beo-pharmacy.source';
import { PharmacySource } from './sources/pharmacy-source';

@Module({
  controllers: [PharmacyController, PharmacyAdminController],
  providers: [
    {
      provide: PHARMACY_CONFIG,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): PharmacyConfig => ({
        scraperEnabled: config.get('PHARMACY_SCRAPER_ENABLED', { infer: true }),
        minTotalRecords: DEFAULT_MIN_TOTAL_RECORDS,
        staleAfterHours: config.get('PHARMACY_STALE_AFTER_HOURS', { infer: true }),
      }),
    },
    { provide: Clock, useClass: SystemClock },
    { provide: AlertNotifier, useClass: LogAlertNotifier },
    {
      provide: PharmacySource,
      inject: [ConfigService, Clock],
      useFactory: (config: ConfigService<Env, true>, clock: Clock) =>
        new BeoPharmacySource(
          {
            userAgent: config.get('PHARMACY_SOURCE_USER_AGENT', { infer: true }),
            district: config.get('PHARMACY_DISTRICT', { infer: true }),
          },
          clock,
        ),
    },
    { provide: PharmacyRepository, useClass: PrismaPharmacyRepository },
    { provide: DataSourceRunRepository, useClass: PrismaDataSourceRunRepository },
    { provide: PharmacyAdminRepository, useClass: PrismaPharmacyAdminRepository },
    PharmacyQueryService,
    PharmacyIngestionService,
    PharmacyJobs,
    PharmacyAdminService,
  ],
  exports: [PharmacyIngestionService, PharmacyQueryService],
})
export class PharmacyModule {}

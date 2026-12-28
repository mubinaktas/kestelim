import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AccountModule } from './account/account.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { AuditModule } from './audit/audit.module';
import { AppContentModule } from './app-content/app-content.module';
import { AppConfigModule } from './app-config/app-config.module';
import { AuthModule } from './auth/auth.module';
import { AuthzModule } from './authz/authz.module';
import { ComplaintModule } from './complaints/complaint.module';
import { RequestIdMiddleware } from './common/request-id.middleware';
import { validateEnv } from './config/env';
import { EventsModule } from './events/events.module';
import { PoiModule } from './poi/poi.module';
import { WasteModule } from './waste/waste.module';
import { OutagesModule } from './outages/outages.module';
import { SurveysModule } from './surveys/surveys.module';
import { LostFoundModule } from './lost-found/lost-found.module';
import { PhotoContestModule } from './photo-contest/photo-contest.module';
import { DirectoryModule } from './directory/directory.module';
import { ObituariesModule } from './obituaries/obituaries.module';
import { SatisfactionModule } from './satisfaction/satisfaction.module';
import { HealthModule } from './health/health.module';
import { HomeModule } from './home/home.module';
import { LocalInfoModule } from './local-info/local-info.module';
import { ContentAdminModule } from './content-admin/content-admin.module';
import { MarketsModule } from './markets/markets.module';
import { PharmacyModule } from './pharmacy/pharmacy.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { LibraryModule } from './library/library.module';
import { NotificationsModule } from './notifications/notifications.module';
import { JobsModule } from './jobs/jobs.module';
import { RateLimitModule } from './rate-limit/rate-limit.module';
import { PushCampaignsModule } from './notifications/campaigns/push-campaigns.module';
import { HttpTelemetryMiddleware } from './observability/http-telemetry.middleware';
import { ObservabilityModule } from './observability/observability.module';
import { PrismaModule } from './prisma/prisma.module';
import { StaffAuthModule } from './staff-auth/staff-auth.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv }),
    ObservabilityModule,
    PrismaModule,
    JobsModule,
    RateLimitModule,
    StorageModule,
    AuthzModule,
    AuditModule,
    NotificationsModule,
    PushCampaignsModule,
    HealthModule,
    AuthModule,
    AccountModule,
    StaffAuthModule,
    PharmacyModule,
    AppConfigModule,
    AppointmentsModule,
    LibraryModule,
    DashboardModule,
    ComplaintModule,
    MarketsModule,
    LocalInfoModule,
    ContentAdminModule,
    HomeModule,
    EventsModule,
    PoiModule,
    AppContentModule,
    WasteModule,
    OutagesModule,
    SurveysModule,
    LostFoundModule,
    PhotoContestModule,
    DirectoryModule,
    ObituariesModule,
    SatisfactionModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware, HttpTelemetryMiddleware).forRoutes('*path');
  }
}

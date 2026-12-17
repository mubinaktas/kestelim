import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AccountModule } from './account/account.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { AuditModule } from './audit/audit.module';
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
import { HealthModule } from './health/health.module';
import { HomeModule } from './home/home.module';
import { LocalInfoModule } from './local-info/local-info.module';
import { MarketsModule } from './markets/markets.module';
import { PharmacyModule } from './pharmacy/pharmacy.module';
import { LibraryModule } from './library/library.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PrismaModule } from './prisma/prisma.module';
import { StaffAuthModule } from './staff-auth/staff-auth.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv }),
    PrismaModule,
    StorageModule,
    AuthzModule,
    AuditModule,
    NotificationsModule,
    HealthModule,
    AuthModule,
    AccountModule,
    StaffAuthModule,
    PharmacyModule,
    AppConfigModule,
    AppointmentsModule,
    LibraryModule,
    ComplaintModule,
    MarketsModule,
    LocalInfoModule,
    HomeModule,
    EventsModule,
    PoiModule,
    WasteModule,
    OutagesModule,
    SurveysModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*path');
  }
}

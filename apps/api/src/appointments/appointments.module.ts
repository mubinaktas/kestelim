import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock, SystemClock } from '../common/clock';
import { JobLock, PgAdvisoryJobLock } from '../common/job-lock';
import type { Env } from '../config/env';
import { AdminAppointmentsController } from './admin/admin-appointments.controller';
import { AdminAppointmentsService } from './admin/admin-appointments.service';
import { AdminCatalogService } from './admin/admin-catalog.service';
import { APPOINTMENT_JOBS_ENABLED, AppointmentJobsScheduler } from './appointment-jobs.scheduler';
import { AppointmentStore } from './appointment.store';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';
import { ReminderService } from './reminder.service';
import { AppointmentReportController } from './reports/appointment-report.controller';
import { AppointmentReportService } from './reports/appointment-report.service';
import { SlotGenerationService } from './slot-generation.service';

@Module({
  controllers: [CatalogController, AppointmentsController, AdminAppointmentsController, AppointmentReportController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: JobLock, useClass: PgAdvisoryJobLock },
    {
      provide: APPOINTMENT_JOBS_ENABLED,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        config.get('JOBS_ENABLED', { infer: true }) && config.get('NODE_ENV', { infer: true }) !== 'test',
    },
    AppointmentStore,
    AppointmentsService,
    CatalogService,
    SlotGenerationService,
    ReminderService,
    AppointmentJobsScheduler,
    AdminCatalogService,
    AdminAppointmentsService,
    AppointmentReportService,
  ],
  exports: [AppointmentStore, AppointmentsService, SlotGenerationService],
})
export class AppointmentsModule {}

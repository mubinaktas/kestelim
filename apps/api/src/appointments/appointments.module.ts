import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { AdminAppointmentsController } from './admin/admin-appointments.controller';
import { AdminAppointmentsService } from './admin/admin-appointments.service';
import { AdminCatalogService } from './admin/admin-catalog.service';
import { AppointmentJobs } from './appointment.jobs';
import { AppointmentStore } from './appointment.store';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';
import { ReminderService } from './reminder.service';
import { SlotGenerationService } from './slot-generation.service';

@Module({
  controllers: [CatalogController, AppointmentsController, AdminAppointmentsController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    AppointmentStore,
    AppointmentsService,
    CatalogService,
    SlotGenerationService,
    ReminderService,
    AppointmentJobs,
    AdminCatalogService,
    AdminAppointmentsService,
  ],
  exports: [AppointmentStore, AppointmentsService, SlotGenerationService],
})
export class AppointmentsModule {}

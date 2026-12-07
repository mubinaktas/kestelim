import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { COMPLAINT_RULES, DEFAULT_COMPLAINT_RULES } from './complaint.config';
import { ComplaintAdminController } from './complaint-admin.controller';
import { ComplaintAdminService } from './complaint-admin.service';
import { ComplaintNotifier, LoggingComplaintNotifier } from './complaint-notifier';
import { ComplaintController } from './complaint.controller';
import { ComplaintRepository } from './complaint.repositories';
import { ComplaintService } from './complaint.service';
import { PrismaComplaintRepository } from './prisma/prisma-complaint.repository';

@Module({
  controllers: [ComplaintController, ComplaintAdminController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: COMPLAINT_RULES, useValue: DEFAULT_COMPLAINT_RULES },
    { provide: ComplaintRepository, useClass: PrismaComplaintRepository },
    { provide: ComplaintNotifier, useClass: LoggingComplaintNotifier },
    ComplaintService,
    ComplaintAdminService,
  ],
  exports: [ComplaintService, ComplaintAdminService, ComplaintRepository, ComplaintNotifier],
})
export class ComplaintModule {}

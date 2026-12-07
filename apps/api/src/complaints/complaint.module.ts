import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { COMPLAINT_RULES, DEFAULT_COMPLAINT_RULES } from './complaint.config';
import { ComplaintController } from './complaint.controller';
import { ComplaintRepository } from './complaint.repositories';
import { ComplaintService } from './complaint.service';
import { PrismaComplaintRepository } from './prisma/prisma-complaint.repository';

@Module({
  controllers: [ComplaintController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: COMPLAINT_RULES, useValue: DEFAULT_COMPLAINT_RULES },
    { provide: ComplaintRepository, useClass: PrismaComplaintRepository },
    ComplaintService,
  ],
  exports: [ComplaintService, ComplaintRepository],
})
export class ComplaintModule {}

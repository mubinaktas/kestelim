import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { COMPLAINT_RULES, DEFAULT_COMPLAINT_RULES } from './complaint.config';
import { ComplaintAdminController } from './complaint-admin.controller';
import { ComplaintAdminService } from './complaint-admin.service';
import { ComplaintNotifier, LoggingComplaintNotifier } from './complaint-notifier';
import { ComplaintController } from './complaint.controller';
import { ComplaintMediaService } from './media/complaint-media.service';
import { ComplaintRepository, ReplyTemplateRepository } from './complaint.repositories';
import { ComplaintSlaService } from './complaint-sla.service';
import { ReplyTemplateController } from './reply-template.controller';
import { ReplyTemplateService } from './reply-template.service';
import { ComplaintService } from './complaint.service';
import { PrismaComplaintRepository, PrismaReplyTemplateRepository } from './prisma/prisma-complaint.repository';

@Module({
  controllers: [ComplaintController, ComplaintAdminController, ReplyTemplateController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: COMPLAINT_RULES, useValue: DEFAULT_COMPLAINT_RULES },
    { provide: ComplaintRepository, useClass: PrismaComplaintRepository },
    { provide: ComplaintNotifier, useClass: LoggingComplaintNotifier },
    ComplaintMediaService,
    ComplaintService,
    ComplaintAdminService,
    { provide: ReplyTemplateRepository, useClass: PrismaReplyTemplateRepository },
    ReplyTemplateService,
    ComplaintSlaService,
  ],
  exports: [ComplaintService, ComplaintAdminService, ComplaintSlaService, ComplaintRepository, ComplaintNotifier],
})
export class ComplaintModule {}

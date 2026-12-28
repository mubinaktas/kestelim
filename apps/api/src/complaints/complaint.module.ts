import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { COMPLAINT_RULES, DEFAULT_COMPLAINT_RULES } from './complaint.config';
import { ComplaintAdminController } from './complaint-admin.controller';
import { ComplaintAdminService } from './complaint-admin.service';
import { ComplaintNotifier, PushComplaintNotifier } from './complaint-notifier';
import { ComplaintController } from './complaint.controller';
import { GuestReportGuard } from './guest-report.guard';
import { ComplaintMediaService } from './media/complaint-media.service';
import { ComplaintReportController } from './reports/complaint-report.controller';
import { ComplaintReportService } from './reports/complaint-report.service';
import { ComplaintRepository, ReplyTemplateRepository } from './complaint.repositories';
import { ComplaintSlaService } from './complaint-sla.service';
import { ComplaintJobs } from './complaint.jobs';
import { ReplyTemplateController } from './reply-template.controller';
import { ReplyTemplateService } from './reply-template.service';
import { ComplaintService } from './complaint.service';
import { PrismaComplaintRepository, PrismaReplyTemplateRepository } from './prisma/prisma-complaint.repository';

import { ConfigService } from '@nestjs/config';
import { AlertNotifier, LogAlertNotifier } from '../common/alert-notifier';
import type { Env } from '../config/env';
import { MediaProcessingService } from './media/media-processing.service';
import { MediaScanRepository, PrismaMediaScanRepository } from './media/media-scan.repository';
import { ClamdVirusScanner, NoVirusScanner, VirusScanner } from './media/virus-scanner';

@Module({
  controllers: [ComplaintController, ComplaintAdminController, ReplyTemplateController, ComplaintReportController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: COMPLAINT_RULES, useValue: DEFAULT_COMPLAINT_RULES },
    { provide: ComplaintRepository, useClass: PrismaComplaintRepository },
    { provide: ComplaintNotifier, useClass: PushComplaintNotifier },
    ComplaintMediaService,
    GuestReportGuard,
    ComplaintService,
    ComplaintAdminService,
    { provide: ReplyTemplateRepository, useClass: PrismaReplyTemplateRepository },
    ReplyTemplateService,
    ComplaintSlaService,
    ComplaintJobs,
    ComplaintReportService,
    { provide: MediaScanRepository, useClass: PrismaMediaScanRepository },
    {
      provide: VirusScanner,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): VirusScanner => {
        const host = config.get('CLAMAV_HOST', { infer: true });
        if (!host) return new NoVirusScanner();
        return new ClamdVirusScanner({
          host,
          port: config.get('CLAMAV_PORT', { infer: true }),
          timeoutMs: config.get('CLAMAV_TIMEOUT_MS', { infer: true }),
        });
      },
    },
    { provide: AlertNotifier, useClass: LogAlertNotifier },
    MediaProcessingService,
  ],
  exports: [ComplaintService, ComplaintAdminService, ComplaintSlaService, ComplaintRepository, ComplaintNotifier],
})
export class ComplaintModule {}

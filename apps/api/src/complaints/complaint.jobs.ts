import { Injectable, OnModuleInit } from '@nestjs/common';
import { JobRegistry } from '../jobs/job-registry';
import { MINUTE_MS } from '../jobs/job.types';
import { ComplaintSlaService } from './complaint-sla.service';
import { MediaProcessingService } from './media/media-processing.service';

/** SLA escalation and auto-close every 5 minutes (K-045); photo scan + thumbnails every minute (K-081). */
@Injectable()
export class ComplaintJobs implements OnModuleInit {
  constructor(
    private readonly registry: JobRegistry,
    private readonly sla: ComplaintSlaService,
    private readonly media: MediaProcessingService,
  ) {}

  onModuleInit(): void {
    this.registry.register({ name: 'complaint-sla-sweep', everyMs: 5 * MINUTE_MS, run: () => this.sla.sweep() });
    this.registry.register({ name: 'complaint-media-scan', everyMs: MINUTE_MS, run: () => this.media.sweep() });
  }
}

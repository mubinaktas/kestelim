import { Injectable, OnModuleInit } from '@nestjs/common';
import { JobRegistry } from '../jobs/job-registry';
import { MINUTE_MS } from '../jobs/job.types';
import { ComplaintSlaService } from './complaint-sla.service';

/** SLA escalation and auto-close every 5 minutes (K-045). */
@Injectable()
export class ComplaintJobs implements OnModuleInit {
  constructor(
    private readonly registry: JobRegistry,
    private readonly sla: ComplaintSlaService,
  ) {}

  onModuleInit(): void {
    this.registry.register({ name: 'complaint-sla-sweep', everyMs: 5 * MINUTE_MS, run: () => this.sla.sweep() });
  }
}

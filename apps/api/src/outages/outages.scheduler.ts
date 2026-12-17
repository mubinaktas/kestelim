import { Injectable, OnModuleInit } from '@nestjs/common';
import { JobRegistry } from '../jobs/job-registry';
import { MINUTE_MS } from '../jobs/job.types';
import { OutagePushService } from './outage-push.service';

/** Outage pushes every minute, through the shared job registry (K-054; lock per run, K-028). */
@Injectable()
export class OutageJobs implements OnModuleInit {
  constructor(
    private readonly registry: JobRegistry,
    private readonly push: OutagePushService,
  ) {}

  onModuleInit(): void {
    this.registry.register({ name: 'outage-push', everyMs: MINUTE_MS, run: () => this.push.run() });
  }
}

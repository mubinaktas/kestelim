import { Injectable, OnModuleInit } from '@nestjs/common';
import { JobRegistry } from '../jobs/job-registry';
import { MINUTE_MS } from '../jobs/job.types';
import { EventReminderService } from './event-reminder.service';

/** Event reminders every 5 minutes, through the shared job registry (K-054; lock per run, K-028). */
@Injectable()
export class EventJobs implements OnModuleInit {
  constructor(
    private readonly registry: JobRegistry,
    private readonly reminders: EventReminderService,
  ) {}

  onModuleInit(): void {
    this.registry.register({ name: 'event-reminders', everyMs: 5 * MINUTE_MS, run: () => this.reminders.run() });
  }
}

import { Injectable, OnModuleInit } from '@nestjs/common';
import { JobRegistry } from '../jobs/job-registry';
import { HOUR_MS, MINUTE_MS } from '../jobs/job.types';
import { ReminderService } from './reminder.service';
import { SlotGenerationService } from './slot-generation.service';

/** Hourly slot generation from weekly templates; reminders every 5 minutes (K-031). */
@Injectable()
export class AppointmentJobs implements OnModuleInit {
  constructor(
    private readonly registry: JobRegistry,
    private readonly slots: SlotGenerationService,
    private readonly reminders: ReminderService,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      name: 'slot-generation',
      everyMs: HOUR_MS,
      firstRunAfterMs: 30_000,
      run: () => this.slots.generateAll(),
    });
    this.registry.register({ name: 'appointment-reminders', everyMs: 5 * MINUTE_MS, run: () => this.reminders.run() });
  }
}

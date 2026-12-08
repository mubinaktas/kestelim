import { Injectable } from '@nestjs/common';
import type { ScheduledJob } from './job.types';

/**
 * Feature modules register their recurring jobs here in `onModuleInit`; the runner picks them up
 * in `onApplicationBootstrap`, after every module has registered.
 */
@Injectable()
export class JobRegistry {
  private readonly jobs = new Map<string, ScheduledJob>();

  register(job: ScheduledJob): void {
    if (this.jobs.has(job.name)) throw new Error(`Duplicate scheduled job: ${job.name}`);
    if (!Number.isFinite(job.everyMs) || job.everyMs < 1000) throw new Error(`Invalid interval for job ${job.name}`);
    this.jobs.set(job.name, job);
  }

  get(name: string): ScheduledJob | undefined {
    return this.jobs.get(name);
  }

  all(): ScheduledJob[] {
    return [...this.jobs.values()];
  }
}

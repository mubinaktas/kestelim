import type { ScheduledJob } from './job.types';

/** Triggers registered jobs on their interval. */
export abstract class JobRunner {
  abstract readonly kind: 'bullmq' | 'in-process';
  abstract start(jobs: ScheduledJob[]): Promise<void>;
  abstract stop(): Promise<void>;
}

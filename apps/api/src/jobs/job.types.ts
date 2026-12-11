/** A recurring background job (CLAUDE.md §3.2: eczane alımı, hatırlatma, SLA kontrolü …). */
export interface ScheduledJob {
  /** Unique, stable name; also the lock and BullMQ scheduler id. */
  name: string;
  /** Interval between runs. */
  everyMs: number;
  /** First run this long after start (in-process runner; BullMQ starts on its own schedule). */
  firstRunAfterMs?: number;
  /** Must be idempotent: a run can be retried or overlap a run on another replica. */
  run(): Promise<unknown>;
}

export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;

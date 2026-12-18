import { Injectable } from '@nestjs/common';
import { collectDefaultMetrics, Counter, Gauge, Histogram, Registry } from 'prom-client';

/**
 * Prometheus metrics (CLAUDE.md §11, K-102). One registry per app instance (tests create many).
 * Route labels are templates (`/api/v1/appointments/:id`), never raw URLs: bounded cardinality
 * and no ids or tracking numbers in the metrics store.
 */
@Injectable()
export class MetricsService {
  readonly registry = new Registry();

  private readonly requests = new Counter({
    name: 'kestelim_http_requests_total',
    help: 'HTTP requests by method, route template and status code',
    labelNames: ['method', 'route', 'status'] as const,
    registers: [this.registry],
  });

  private readonly duration = new Histogram({
    name: 'kestelim_http_request_duration_seconds',
    help: 'HTTP request duration by method, route template and status class',
    labelNames: ['method', 'route', 'status_class'] as const,
    // SLO: p95 < 0.1 s cached, < 0.4 s uncached (CLAUDE.md §11).
    buckets: [0.01, 0.025, 0.05, 0.1, 0.2, 0.4, 0.8, 1.5, 3, 6],
    registers: [this.registry],
  });

  // ── Background jobs (K-112): alert on "no success for N × interval", not on a single failure. ──
  private readonly jobRuns = new Counter({
    name: 'kestelim_job_runs_total',
    help: 'Scheduled job runs by job and outcome (done, failed, skipped-locked = another replica held the lock)',
    labelNames: ['job', 'outcome'] as const,
    registers: [this.registry],
  });

  private readonly jobDuration = new Histogram({
    name: 'kestelim_job_duration_seconds',
    help: 'Duration of scheduled job runs that executed (done or failed)',
    labelNames: ['job'] as const,
    buckets: [0.05, 0.25, 1, 5, 15, 60, 300],
    registers: [this.registry],
  });

  private readonly jobLastSuccess = new Gauge({
    name: 'kestelim_job_last_success_timestamp_seconds',
    help: 'Unix time of the last successful run of each job on this replica',
    labelNames: ['job'] as const,
    registers: [this.registry],
  });

  constructor() {
    collectDefaultMetrics({ register: this.registry, prefix: 'kestelim_' });
  }

  observeJob(job: string, outcome: 'done' | 'failed' | 'skipped-locked', seconds: number, at: Date): void {
    this.jobRuns.inc({ job, outcome });
    if (outcome === 'skipped-locked') return;
    this.jobDuration.observe({ job }, seconds);
    if (outcome === 'done') this.jobLastSuccess.set({ job }, at.getTime() / 1000);
  }

  observeRequest(method: string, route: string, status: number, seconds: number): void {
    this.requests.inc({ method, route, status: String(status) });
    this.duration.observe({ method, route, status_class: `${Math.floor(status / 100)}xx` }, seconds);
  }

  contentType(): string {
    return this.registry.contentType;
  }

  render(): Promise<string> {
    return this.registry.metrics();
  }
}

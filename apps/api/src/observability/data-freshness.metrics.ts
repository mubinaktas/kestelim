import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Gauge } from 'prom-client';
import type { Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { MetricsService } from './metrics.service';

const CACHE_MS = 30_000;

/**
 * Freshness of external data sources (K-112), read from `data_source_runs` at scrape time: alert when the pharmacy
 * duty source has not succeeded for longer than the app's own staleness warning (CLAUDE.md §6.5, 24 h). Values come
 * from the database, so every replica reports the same, whichever replica ran the import. Cached for 30 s so a
 * Prometheus scrape never costs more than one small query per 30 s.
 */
@Injectable()
export class DataFreshnessMetrics implements OnModuleInit {
  private readonly logger = new Logger(DataFreshnessMetrics.name);
  private cache: { at: number; rows: { source: string; lastSuccess: Date | null; lastRun: Date | null }[] } | null = null;

  constructor(
    private readonly metrics: MetricsService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  onModuleInit(): void {
    const rows = (): ReturnType<DataFreshnessMetrics['rows']> => this.rows();
    new Gauge({
      name: 'kestelim_build_info',
      help: 'Always 1; the version label is APP_VERSION (git sha / image tag) of this replica',
      labelNames: ['version'] as const,
      registers: [this.metrics.registry],
    }).set({ version: this.config.get('APP_VERSION', { infer: true }) ?? 'unknown' }, 1);

    new Gauge({
      name: 'kestelim_data_source_last_success_timestamp_seconds',
      help: 'Unix time of the last SUCCESS run per external data source (data_source_runs)',
      labelNames: ['source'] as const,
      registers: [this.metrics.registry],
      async collect() {
        this.reset();
        for (const r of await rows()) if (r.lastSuccess) this.set({ source: r.source }, r.lastSuccess.getTime() / 1000);
      },
    });
    new Gauge({
      name: 'kestelim_data_source_last_run_timestamp_seconds',
      help: 'Unix time of the last finished run (any status) per external data source',
      labelNames: ['source'] as const,
      registers: [this.metrics.registry],
      async collect() {
        this.reset();
        for (const r of await rows()) if (r.lastRun) this.set({ source: r.source }, r.lastRun.getTime() / 1000);
      },
    });
  }

  /** Next scrape reads the database again (tests; also handy after a manual import). */
  clearCache(): void {
    this.cache = null;
  }

  private async rows(): Promise<{ source: string; lastSuccess: Date | null; lastRun: Date | null }[]> {
    if (this.cache && Date.now() - this.cache.at < CACHE_MS) return this.cache.rows;
    try {
      const rows = await this.prisma.$queryRaw<{ source: string; last_success: Date | null; last_run: Date | null }[]>`
        SELECT source,
               max(finished_at) FILTER (WHERE status = 'SUCCESS') AS last_success,
               max(finished_at) AS last_run
        FROM data_source_runs WHERE finished_at IS NOT NULL GROUP BY source`;
      this.cache = { at: Date.now(), rows: rows.map((r) => ({ source: r.source, lastSuccess: r.last_success, lastRun: r.last_run })) };
    } catch (err) {
      // A database problem shows up in /health/ready and the HTTP metrics; the scrape itself must still succeed.
      this.logger.warn(`data source freshness unavailable: ${err instanceof Error ? err.message : String(err)}`);
      return this.cache?.rows ?? [];
    }
    return this.cache.rows;
  }
}

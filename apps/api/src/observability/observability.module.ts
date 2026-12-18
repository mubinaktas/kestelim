import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import { DataFreshnessMetrics } from './data-freshness.metrics';
import { createErrorReporter, ErrorReporter } from './error-reporter';
import { HttpTelemetryMiddleware } from './http-telemetry.middleware';
import { MetricsController } from './metrics.controller';
import { MetricsService } from './metrics.service';

@Global()
@Module({
  controllers: [MetricsController],
  providers: [
    MetricsService,
    DataFreshnessMetrics,
    HttpTelemetryMiddleware,
    {
      provide: ErrorReporter,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        createErrorReporter(config.get('SENTRY_DSN', { infer: true }), config.get('NODE_ENV', { infer: true })),
    },
  ],
  exports: [MetricsService, ErrorReporter, HttpTelemetryMiddleware],
})
export class ObservabilityModule {}

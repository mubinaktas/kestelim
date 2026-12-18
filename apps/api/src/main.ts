import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { buildOpenApiDocument, configureApp } from './app.setup';
import { RedactingLogger } from './common/redacting-logger';
import type { Env } from './config/env';
import { ShutdownState } from './health/shutdown-state';

async function bootstrap(): Promise<void> {
  const structuredLogs = ['production', 'staging'].includes(process.env.NODE_ENV ?? '');
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new RedactingLogger({ json: structuredLogs, colors: !structuredLogs }),
  });
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  const trustProxy = config.get('TRUST_PROXY', { infer: true });
  if (trustProxy !== false) app.set('trust proxy', trustProxy);
  const swaggerUi = config.get('NODE_ENV', { infer: true }) !== 'production';
  configureApp(app, { corsOrigins: config.get('CORS_ORIGINS', { infer: true }), swaggerUi });
  // Graceful shutdown (K-112): on SIGTERM/SIGINT first report "draining" on /health/ready while still serving, so the
  // load balancer stops sending traffic; then close (hooks run: jobs stop, Prisma disconnects). Nest's own
  // enableShutdownHooks() would close at once, and Prisma disconnects before any drain hook could run.
  const drainMs = config.get('SHUTDOWN_DRAIN_SECONDS', { infer: true }) * 1000;
  let closing = false;
  const shutdown = (signal: NodeJS.Signals): void => {
    if (closing) return;
    closing = true;
    app.get(ShutdownState).startDraining();
    setTimeout(() => {
      app
        .close()
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
    }, drainMs);
    process.stdout.write(`${signal}: draining for ${drainMs} ms, then closing\n`);
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);

  if (swaggerUi) {
    SwaggerModule.setup('api/docs', app, buildOpenApiDocument(app));
  }

  await app.listen(config.get('PORT', { infer: true }));
}

void bootstrap();

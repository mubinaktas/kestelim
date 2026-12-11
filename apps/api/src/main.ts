import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { buildOpenApiDocument, configureApp } from './app.setup';
import { RedactingLogger } from './common/redacting-logger';
import type { Env } from './config/env';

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
  app.enableShutdownHooks();

  if (swaggerUi) {
    SwaggerModule.setup('api/docs', app, buildOpenApiDocument(app));
  }

  await app.listen(config.get('PORT', { infer: true }));
}

void bootstrap();

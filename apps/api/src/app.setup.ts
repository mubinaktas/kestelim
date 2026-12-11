import { INestApplication, RequestMethod, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { ErrorReporter } from './observability/error-reporter';

export const API_PREFIX = 'api/v1';

/** Shared HTTP setup for main.ts, e2e tests and the OpenAPI export script. */
export function configureApp(app: INestApplication, opts: { corsOrigins?: string[] } = {}): void {
  app.use(helmet());
  app.enableCors({ origin: opts.corsOrigins ?? [], credentials: true });
  app.setGlobalPrefix(API_PREFIX, {
    exclude: [
      { path: 'health', method: RequestMethod.GET },
      { path: 'health/ready', method: RequestMethod.GET },
      { path: 'metrics', method: RequestMethod.GET },
    ],
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new HttpExceptionFilter(errorReporterOf(app)));
}

/** The app's ErrorReporter when ObservabilityModule is loaded (small test apps run without it). */
function errorReporterOf(app: INestApplication): ErrorReporter | undefined {
  try {
    return app.get(ErrorReporter, { strict: false });
  } catch {
    return undefined;
  }
}

export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('KESTELİM API')
    .setDescription('Kestel hemşehri uygulaması — vatandaş ve yönetim paneli API’si')
    .setVersion('v1')
    .addBearerAuth()
    .build();
  return SwaggerModule.createDocument(app, config);
}

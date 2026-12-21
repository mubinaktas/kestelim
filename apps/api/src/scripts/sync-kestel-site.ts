import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { KestelSiteSyncService } from '../kestel-site/kestel-site-sync.service';

/** One read of kestel.bel.tr (muhtars, phone directory); run by a scheduler at most a few times a day. Exit 1 if any part failed. */
async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'warn', 'error'] });
  try {
    const outcome = await app.get(KestelSiteSyncService).run();
    process.stdout.write(`${JSON.stringify(outcome)}\n`);
    process.exitCode = Object.values(outcome).includes('FAILED') ? 1 : 0;
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`${err instanceof Error ? (err.stack ?? err.message) : String(err)}\n`);
  process.exitCode = 1;
});

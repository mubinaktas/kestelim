import './disable-jobs';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PharmacyIngestionService } from '../pharmacy/pharmacy-ingestion.service';

/**
 * One duty-pharmacy update, for a scheduler (cron / BullMQ worker) to run 2–4 times a day.
 * Exit codes: 0 saved (SUCCESS/PARTIAL) or scraper disabled, 1 failed (previous data kept).
 */
async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'warn', 'error'] });
  try {
    const outcome = await app.get(PharmacyIngestionService).run();
    process.stdout.write(`${JSON.stringify(outcome)}\n`);
    process.exitCode = outcome.status === 'FAILED' ? 1 : 0;
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`${err instanceof Error ? (err.stack ?? err.message) : String(err)}\n`);
  process.exitCode = 1;
});

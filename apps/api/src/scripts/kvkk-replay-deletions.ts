import './disable-jobs';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DeletionJournalService } from '../account/deletion-journal.service';
import { AppModule } from '../app.module';

/**
 * `npm run kvkk:replay-deletions` — run once after restoring the database from a backup (docs/YEDEK-TATBIKAT.md §4,
 * K-114), BEFORE the API takes traffic again: accounts deleted after the backup was taken are deleted again.
 * Idempotent. Prints a JSON summary; exit 1 if the journal cannot be read.
 */
async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const result = await app.get(DeletionJournalService).replay();
    process.stdout.write(`${JSON.stringify(result)}\n`);
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`${err instanceof Error ? (err.stack ?? err.message) : String(err)}\n`);
  process.exitCode = 1;
});

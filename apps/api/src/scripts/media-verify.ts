import './disable-jobs';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';
import { MediaIntegrityService } from '../storage/media-integrity.service';
import { ObjectStorage } from '../storage/object-storage';

/**
 * `npm run media:verify` — after a database restore: every photo the database references must exist in object
 * storage (docs/YEDEK-TATBIKAT.md, K-113). Prints a JSON report; exit 1 if anything is missing. Read-only.
 */
async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const report = await new MediaIntegrityService(app.get(PrismaService), app.get(ObjectStorage)).check();
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    if (!report.ok) process.exitCode = 1;
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`${err instanceof Error ? (err.stack ?? err.message) : String(err)}\n`);
  process.exitCode = 2;
});

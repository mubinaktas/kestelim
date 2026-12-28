import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { importSiteBundle, readSiteBundle } from '../app-content/site-import';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Fills the panel with what the app reads from the municipality's sites (docs/KARARLAR.md K-278). Only adds what is missing.
 *   npm run site-content:import -w apps/api -- /path/to/site-content.json
 */
async function main(): Promise<void> {
  const file = process.argv[2];
  if (!file) throw new Error('usage: site-content:import <file>');
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    process.stdout.write(`${JSON.stringify(await importSiteBundle(app.get(PrismaService), await readSiteBundle(file)))}\n`);
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exitCode = 1;
});

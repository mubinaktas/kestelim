import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { readSeed, seedAppContent } from '../app-content/app-content.seed';
import { seedReportTopics } from '../complaints/report-topics';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Fills "Uygulama içeriği" with what the citizen app carries (docs/KARARLAR.md K-276). Only adds what is missing.
 *   npm run app-content:seed -w apps/api
 */
async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const prisma = app.get(PrismaService);
    process.stdout.write(`${JSON.stringify({ ...(await seedAppContent(prisma, await readSeed())), topics: await seedReportTopics(prisma) })}\n`);
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exitCode = 1;
});

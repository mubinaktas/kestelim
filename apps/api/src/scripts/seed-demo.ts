import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { SlotGenerationService } from '../appointments/slot-generation.service';
import { assertDemoTarget, seedDemo } from '../demo/demo-seed';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Fills a DEMO database with [DEMO]-labelled content (docs/KARARLAR.md K-107). Idempotent.
 *   NODE_ENV=staging DATABASE_URL=postgresql://…/kestelim_demo npm run demo:seed -w apps/api
 */
async function main(): Promise<void> {
  assertDemoTarget(process.env.NODE_ENV, process.env.DATABASE_URL ?? '');
  // Loaded only after the guard: importing AppModule already validates the environment.
  const { AppModule } = await import('../app.module');
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const slots = app.get(SlotGenerationService);
    const result = await seedDemo(app.get(PrismaService), { now: new Date(), generateSlots: (id) => slots.generateForService(id) });
    process.stdout.write(`${JSON.stringify(result)}\n`);
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exitCode = 1;
});

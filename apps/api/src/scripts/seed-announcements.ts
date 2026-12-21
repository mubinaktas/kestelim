import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Loads announcements taken from kestel.bel.tr news (own wording, short, source line in the body;
 * CLAUDE.md §0.2). Idempotent by title. Run: npm run seed:announcements -w apps/api
 */
interface Row {
  title: string;
  body: string;
  type: 'ANNOUNCEMENT' | 'OUTAGE' | 'EVENT' | 'EMERGENCY';
  publishStartAt: string;
  publishEndAt?: string;
}

async function main(): Promise<void> {
  const rows = JSON.parse(readFileSync(join(__dirname, '..', '..', 'data', 'kestel-announcements.json'), 'utf8')) as Row[];
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const prisma = app.get(PrismaService);
    let created = 0;
    for (const r of rows) {
      const data = { title: r.title, body: r.body, type: r.type, publishStartAt: new Date(r.publishStartAt), publishEndAt: r.publishEndAt ? new Date(r.publishEndAt) : null };
      const existing = await prisma.announcement.findFirst({ where: { title: r.title, deletedAt: null } });
      if (existing) await prisma.announcement.update({ where: { id: existing.id }, data });
      else {
        await prisma.announcement.create({ data });
        created += 1;
      }
    }
    process.stdout.write(`Announcements: ${created} created, ${rows.length - created} updated.\n`);
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});

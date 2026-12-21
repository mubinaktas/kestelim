import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Loads real Kestel data read from kestel.bel.tr (see docs/VERI-KAYNAKLARI.md): 23 müdürlük and the
 * 35 mahalle with their muhtar. Idempotent (upsert by name); only touches the fields it owns, so
 * staff edits to other fields survive. Run: npm run seed:kestel -w apps/api
 */
const CHECKED_AT = new Date('2026-12-21T00:00:00+03:00');
const SOURCE_UNITS = 'https://www.kestel.bel.tr/mudurlukler';
const SOURCE_PHONES = 'https://www.kestel.bel.tr/sayfa/telefon-rehberi';

interface NeighborhoodRow { name: string; muhtarName: string; muhtarPhone: string }

async function main(): Promise<void> {
  const dir = join(__dirname, '..', '..', 'data');
  const units = JSON.parse(readFileSync(join(dir, 'kestel-units.json'), 'utf8')) as string[];
  const hoods = JSON.parse(readFileSync(join(dir, 'kestel-neighborhoods.json'), 'utf8')) as NeighborhoodRow[];

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const prisma = app.get(PrismaService);
    for (const name of units) {
      await prisma.unit.upsert({
        where: { name },
        create: { name, source: SOURCE_UNITS, sourceCheckedAt: CHECKED_AT },
        update: { source: SOURCE_UNITS, sourceCheckedAt: CHECKED_AT },
      });
    }
    for (const h of hoods) {
      const data = { muhtarName: h.muhtarName, muhtarPhone: h.muhtarPhone, source: SOURCE_PHONES, sourceCheckedAt: CHECKED_AT };
      await prisma.neighborhood.upsert({ where: { name: h.name }, create: { name: h.name, ...data }, update: data });
    }
    process.stdout.write(`Seeded ${units.length} units and ${hoods.length} neighborhoods.\n`);
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`${err instanceof Error ? (err.stack ?? err.message) : String(err)}\n`);
  process.exitCode = 1;
});

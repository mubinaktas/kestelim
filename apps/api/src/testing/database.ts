import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Repository integration tests against a real PostgreSQL (docs/KARARLAR.md K-016).
 * They run only when TEST_DATABASE_URL points at a migrated, throwaway database — CI sets it to
 * its postgres service after `prisma migrate deploy`; locally use any disposable PostgreSQL.
 * Without it they are skipped, so `npm test` needs no database.
 *
 *   npm run test:db -w apps/api     # runs *.db.spec.ts one file at a time
 */
export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL?.trim() || undefined;

export const describeDb: jest.Describe = TEST_DATABASE_URL ? describe : describe.skip;

export function createTestPrisma(): PrismaService {
  if (!TEST_DATABASE_URL) throw new Error('TEST_DATABASE_URL is not set');
  const config = { get: () => TEST_DATABASE_URL } as unknown as ConfigService<Env, true>;
  return new PrismaService(config);
}

/**
 * Empties the given tables (and what references them). Never point TEST_DATABASE_URL at a
 * database whose data matters: this deletes rows.
 */
export async function truncate(prisma: PrismaService, tables: string[]): Promise<void> {
  if (tables.some((t) => !/^[a-z_]+$/.test(t))) throw new Error('invalid table name');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tables.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY CASCADE`);
}

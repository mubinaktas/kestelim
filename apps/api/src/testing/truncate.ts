import type { PrismaClient } from '../generated/prisma/client';

/**
 * Empties the given tables (and what references them) between tests that share one suite database
 * (see testing/db.ts). Only for throwaway test databases.
 */
export async function truncate(prisma: Pick<PrismaClient, '$executeRawUnsafe'>, tables: string[]): Promise<void> {
  if (tables.some((t) => !/^[a-z_]+$/.test(t))) throw new Error('invalid table name');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tables.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY CASCADE`);
}

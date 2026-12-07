import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { sha256Hex } from './crypto';

/** Ensures a scheduled job runs on one API replica at a time (docs/KARARLAR.md K-028). */
export abstract class JobLock {
  /** Runs `fn` if the lock is free and returns true; returns false without running otherwise. */
  abstract runExclusive(name: string, fn: () => Promise<void>): Promise<boolean>;
}

/** PostgreSQL transaction-level advisory lock, held for as long as `fn` runs. */
@Injectable()
export class PgAdvisoryJobLock extends JobLock {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async runExclusive(name: string, fn: () => Promise<void>): Promise<boolean> {
    const key = BigInt.asIntN(64, BigInt(`0x${sha256Hex(`kestelim-job:${name}`).slice(0, 16)}`));
    return this.prisma.$transaction(
      async (tx) => {
        const [{ locked }] = await tx.$queryRaw<{ locked: boolean }[]>`SELECT pg_try_advisory_xact_lock(${key}) AS locked`;
        if (!locked) return false;
        await fn();
        return true;
      },
      { timeout: 15 * 60 * 1000, maxWait: 10_000 },
    );
  }
}

export class InProcessJobLock extends JobLock {
  private readonly held = new Set<string>();
  async runExclusive(name: string, fn: () => Promise<void>): Promise<boolean> {
    if (this.held.has(name)) return false;
    this.held.add(name);
    try {
      await fn();
      return true;
    } finally {
      this.held.delete(name);
    }
  }
}

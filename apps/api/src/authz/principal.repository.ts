import { Injectable } from '@nestjs/common';
import type { AccountStatus, Role } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';

export interface PrincipalRecord {
  id: string;
  role: Role;
  status: AccountStatus;
  unitIds: string[];
}

/** Loads the current role/status/units of a token subject on every request (no stale roles). */
export abstract class PrincipalRepository {
  abstract load(userId: string): Promise<PrincipalRecord | null>;
}

@Injectable()
export class PrismaPrincipalRepository extends PrincipalRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async load(userId: string): Promise<PrincipalRecord | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, status: true, staffUnits: { select: { unitId: true } } },
    });
    if (!user) return null;
    return { id: user.id, role: user.role, status: user.status, unitIds: user.staffUnits.map((s) => s.unitId) };
  }
}

export class InMemoryPrincipalRepository extends PrincipalRepository {
  readonly users = new Map<string, PrincipalRecord>();

  load(userId: string): Promise<PrincipalRecord | null> {
    const u = this.users.get(userId);
    return Promise.resolve(u ? { ...u, unitIds: [...u.unitIds] } : null);
  }
}

import { HttpStatus, Injectable } from '@nestjs/common';
import type { Principal } from '../authz/principal';
import { assertUnitAccess } from '../authz/unit-scope';
import { ApiError } from '../common/api-error';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { LibraryRulesDto, ResourceDto, UpdateResourceDto } from './library.dto';
import { LibraryService } from './library.service';

/** Panel: library halls, desks, rooms and rules (LIBRARY_STAFF of the library, admins). */
@Injectable()
export class LibraryAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly library: LibraryService,
  ) {}

  async getRules(p: Principal, unitId: string) {
    assertUnitAccess(p, unitId);
    return this.library.rules(unitId);
  }

  async putRules(p: Principal, unitId: string, dto: LibraryRulesDto) {
    assertUnitAccess(p, unitId);
    if (dto.openMinute >= dto.closeMinute || dto.maxBlockMinutes < dto.slotGranularityMin) {
      throw new ApiError('INVALID_TEMPLATE', HttpStatus.BAD_REQUEST);
    }
    const data = { ...dto, examPeriods: dto.examPeriods as unknown as Prisma.InputJsonValue };
    await this.prisma.libraryRules.upsert({ where: { unitId }, create: { unitId, ...data }, update: data });
    return this.library.rules(unitId);
  }

  async listResources(p: Principal, unitId: string) {
    assertUnitAccess(p, unitId);
    return this.prisma.libraryResource.findMany({ where: { unitId }, orderBy: [{ zone: 'asc' }, { name: 'asc' }] });
  }

  /** Bulk add (a reading hall has dozens of desks). All-or-nothing. */
  async addResources(p: Principal, unitId: string, items: ResourceDto[]) {
    assertUnitAccess(p, unitId);
    return uniqueName(async () => {
      const { count } = await this.prisma.libraryResource.createMany({
        data: items.map((r) => ({ unitId, ...r, features: r.features ?? [] })),
      });
      return { created: count };
    });
  }

  async updateResource(p: Principal, id: string, dto: UpdateResourceDto) {
    const r = await this.prisma.libraryResource.findUnique({ where: { id }, select: { unitId: true } });
    assertUnitAccess(p, r?.unitId);
    // Renaming onto another desk's name in the same library: 409, not a 500 (UNIQUE(unit_id, name)).
    return uniqueName(() => this.prisma.libraryResource.update({ where: { id }, data: dto }));
  }
}

async function uniqueName<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') throw new ApiError('UNIT_NAME_TAKEN', HttpStatus.CONFLICT);
    throw err;
  }
}

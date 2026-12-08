import { HttpStatus, Injectable } from '@nestjs/common';
import { hasAllUnitsAccess, Principal, unitFilter } from '../authz';
import { ApiError } from '../common/api-error';
import { ReplyTemplateRecord, ReplyTemplateRepository } from './complaint.repositories';

/**
 * Canned replies (CLAUDE.md §8.1). Staff read the templates of their units plus the shared ones;
 * unit managers maintain their unit's templates; ADMIN also maintains shared (unit-less) ones.
 */
@Injectable()
export class ReplyTemplateService {
  constructor(private readonly repo: ReplyTemplateRepository) {}

  list(p: Principal, categoryId?: string): Promise<ReplyTemplateRecord[]> {
    return this.repo.list(unitFilter(p), categoryId);
  }

  async create(
    p: Principal,
    data: { title: string; body: string; unitId?: string | null; categoryId?: string | null },
  ): Promise<ReplyTemplateRecord> {
    const unitId = data.unitId ?? null;
    this.assertCanManage(p, unitId);
    return this.repo.create({ title: data.title.trim(), body: data.body.trim(), unitId, categoryId: data.categoryId ?? null });
  }

  async update(
    p: Principal,
    id: string,
    patch: { title?: string; body?: string; categoryId?: string | null; active?: boolean },
  ): Promise<ReplyTemplateRecord> {
    const t = await this.repo.findById(id);
    if (!t) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    this.assertCanManage(p, t.unitId, true);
    return this.repo.update(id, {
      ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
      ...(patch.body !== undefined ? { body: patch.body.trim() } : {}),
      ...(patch.categoryId !== undefined ? { categoryId: patch.categoryId } : {}),
      ...(patch.active !== undefined ? { active: patch.active } : {}),
    });
  }

  private assertCanManage(p: Principal, unitId: string | null, existing = false): void {
    if (hasAllUnitsAccess(p)) return;
    const allowed = p.role === 'UNIT_MANAGER' && unitId !== null && p.unitIds.includes(unitId);
    if (allowed) return;
    // Someone else's unit template "does not exist"; for a new one the request is simply not allowed.
    throw existing && unitId !== null && !p.unitIds.includes(unitId)
      ? new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND)
      : new ApiError('FORBIDDEN', HttpStatus.FORBIDDEN);
  }
}

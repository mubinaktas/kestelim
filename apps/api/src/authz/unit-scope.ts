import { HttpStatus } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { canAccessUnit, Principal } from './principal';

/**
 * Service-level check for records whose unit is only known after loading them
 * (an appointment, a complaint). Throws NOT_FOUND rather than FORBIDDEN so that ids of
 * other units' records cannot be probed (IDOR, CLAUDE.md §10.2).
 */
export function assertUnitAccess(p: Principal, unitId: string | null | undefined): void {
  if (!unitId || !canAccessUnit(p, unitId)) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
}

/** Same idea for citizen-owned records: someone else's record simply "does not exist". */
export function assertOwner(p: Principal, ownerUserId: string | null | undefined): void {
  if (p.audience !== 'citizen' || !ownerUserId || ownerUserId !== p.userId) {
    throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
  }
}

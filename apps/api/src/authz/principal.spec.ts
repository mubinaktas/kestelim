import { canAccessUnit, Principal, unitFilter } from './principal';

const U1 = 'unit-1';
const U2 = 'unit-2';

function p(role: Principal['role'], unitIds: string[] = [U1], audience: Principal['audience'] = 'staff'): Principal {
  return { userId: 'u', role, audience, deviceId: null, unitIds };
}

describe('unit scope (CLAUDE.md §2: STAFF only sees own unit)', () => {
  it.each([
    ['STAFF', U1, true],
    ['STAFF', U2, false],
    ['UNIT_MANAGER', U1, true],
    ['UNIT_MANAGER', U2, false],
    ['LIBRARY_STAFF', U1, true],
    ['LIBRARY_STAFF', U2, false],
    ['CONTENT_EDITOR', U1, false],
    ['ADMIN', U2, true],
    ['SUPER_ADMIN', U2, true],
  ] as const)('%s → %s: %s', (role, unit, expected) => {
    expect(canAccessUnit(p(role), unit)).toBe(expected);
  });

  it('a citizen token never has unit access, whatever the role column says', () => {
    expect(canAccessUnit(p('ADMIN', [U1], 'citizen'), U1)).toBe(false);
    expect(canAccessUnit(p('CITIZEN', [U1], 'citizen'), U1)).toBe(false);
  });

  it('unitFilter: null for admins, own units for staff, empty for others', () => {
    expect(unitFilter(p('ADMIN'))).toBeNull();
    expect(unitFilter(p('STAFF', [U1, U2]))).toEqual([U1, U2]);
    expect(unitFilter(p('STAFF', []))).toEqual([]);
    expect(unitFilter(p('CONTENT_EDITOR'))).toEqual([]);
    expect(unitFilter(p('CITIZEN', [], 'citizen'))).toEqual([]);
  });
});

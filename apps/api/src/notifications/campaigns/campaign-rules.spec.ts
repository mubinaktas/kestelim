import type { Role } from '../../auth/auth.types';
import type { Principal } from '../../authz/principal';
import { campaignUnitFilter, canSend, CATEGORY_TOPIC, CampaignTarget, validateTarget } from './campaign-rules';

const U1 = '00000000-0000-7000-8000-000000000001';
const U2 = '00000000-0000-7000-8000-000000000002';
const staff = (role: Role, unitIds: string[] = []): Principal => ({ userId: 'x', role, audience: 'staff', deviceId: null, unitIds });
const from = new Date('2026-12-10T06:00:00Z');
const to = new Date('2026-12-11T06:00:00Z');

describe('campaign rules (K-036)', () => {
  it('maps categories to notification settings; emergency cannot be turned off', () => {
    expect(CATEGORY_TOPIC.ANNOUNCEMENT).toBe('announcements');
    expect(CATEGORY_TOPIC.MARKET_DAY).toBe('marketDay');
    expect(CATEGORY_TOPIC.APPOINTMENT).toBe('appointmentReminders');
    expect(CATEGORY_TOPIC.EMERGENCY).toBeNull();
  });

  it.each<[string, CampaignTarget, boolean]>([
    ['ALL alone', { category: 'ANNOUNCEMENT', audience: 'ALL' }, true],
    ['ALL with neighbourhoods', { category: 'ANNOUNCEMENT', audience: 'ALL', neighborhoodIds: [U1] }, false],
    ['NEIGHBORHOODS without ids', { category: 'OUTAGE', audience: 'NEIGHBORHOODS', neighborhoodIds: [] }, false],
    ['NEIGHBORHOODS with ids', { category: 'OUTAGE', audience: 'NEIGHBORHOODS', neighborhoodIds: [U1] }, true],
    ['USERS with ids', { category: 'EVENT', audience: 'USERS', userIds: [U1] }, true],
    ['UNIT_APPOINTMENTS without window', { category: 'APPOINTMENT', audience: 'UNIT_APPOINTMENTS', unitId: U1 }, false],
    ['UNIT_APPOINTMENTS reversed window', { category: 'APPOINTMENT', audience: 'UNIT_APPOINTMENTS', unitId: U1, windowFrom: to, windowTo: from }, false],
    ['UNIT_APPOINTMENTS ok', { category: 'APPOINTMENT', audience: 'UNIT_APPOINTMENTS', unitId: U1, windowFrom: from, windowTo: to }, true],
    ['UNIT_APPOINTMENTS 40-day window', { category: 'APPOINTMENT', audience: 'UNIT_APPOINTMENTS', unitId: U1, windowFrom: from, windowTo: new Date(from.getTime() + 40 * 86_400_000) }, false],
    ['APPOINTMENT district-wide', { category: 'APPOINTMENT', audience: 'ALL' }, false],
    ['ANNOUNCEMENT to appointment holders', { category: 'ANNOUNCEMENT', audience: 'UNIT_APPOINTMENTS', unitId: U1, windowFrom: from, windowTo: to }, false],
  ])('validateTarget: %s', (_name, t, ok) => {
    expect(validateTarget(t) === null).toBe(ok);
  });

  it('only admins send emergency alerts or pick individual people', () => {
    expect(canSend(staff('CONTENT_EDITOR'), { category: 'EMERGENCY', audience: 'ALL' })).toBe(false);
    expect(canSend(staff('ADMIN'), { category: 'EMERGENCY', audience: 'ALL' })).toBe(true);
    expect(canSend(staff('CONTENT_EDITOR'), { category: 'EVENT', audience: 'USERS', userIds: [U1] })).toBe(false);
    expect(canSend(staff('SUPER_ADMIN'), { category: 'EVENT', audience: 'USERS', userIds: [U1] })).toBe(true);
  });

  it('content editors send district/neighbourhood pushes; unit managers only to their unit’s appointments', () => {
    expect(canSend(staff('CONTENT_EDITOR'), { category: 'ANNOUNCEMENT', audience: 'ALL' })).toBe(true);
    expect(canSend(staff('UNIT_MANAGER', [U1]), { category: 'ANNOUNCEMENT', audience: 'ALL' })).toBe(false);
    const appt = (unitId: string): CampaignTarget => ({ category: 'APPOINTMENT', audience: 'UNIT_APPOINTMENTS', unitId, windowFrom: from, windowTo: to });
    expect(canSend(staff('UNIT_MANAGER', [U1]), appt(U1))).toBe(true);
    expect(canSend(staff('UNIT_MANAGER', [U1]), appt(U2))).toBe(false);
    expect(canSend(staff('CONTENT_EDITOR'), appt(U1))).toBe(false);
    expect(canSend(staff('STAFF', [U1]), appt(U1))).toBe(false);
    expect(canSend({ ...staff('ADMIN'), audience: 'citizen' }, { category: 'ANNOUNCEMENT', audience: 'ALL' })).toBe(false);
  });

  it('list visibility', () => {
    expect(campaignUnitFilter(staff('CONTENT_EDITOR'))).toBeNull();
    expect(campaignUnitFilter(staff('UNIT_MANAGER', [U1]))).toEqual([U1]);
    expect(campaignUnitFilter(staff('STAFF', [U1]))).toEqual([]);
  });
});

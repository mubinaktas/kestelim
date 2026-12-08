import { canStaffTransition, isOpen } from './complaint-status';
import { COMPLAINT_STATUSES } from './complaint.types';

describe('complaint status workflow', () => {
  it('follows the main path', () => {
    expect(canStaffTransition('RECEIVED', 'TRIAGED')).toBe(true);
    expect(canStaffTransition('TRIAGED', 'ASSIGNED')).toBe(true);
    expect(canStaffTransition('ASSIGNED', 'IN_PROGRESS')).toBe(true);
    expect(canStaffTransition('IN_PROGRESS', 'RESOLVED')).toBe(true);
    expect(canStaffTransition('RESOLVED', 'CLOSED')).toBe(true);
  });

  it('never leaves a terminal state and never skips back to RECEIVED', () => {
    for (const to of COMPLAINT_STATUSES) {
      expect(canStaffTransition('CLOSED', to)).toBe(false);
      expect(canStaffTransition('REJECTED', to)).toBe(false);
      expect(canStaffTransition(to, 'RECEIVED')).toBe(false);
    }
  });

  it('leaves REOPENED to the citizen only', () => {
    for (const from of COMPLAINT_STATUSES) expect(canStaffTransition(from, 'REOPENED')).toBe(false);
  });

  it('counts only waiting states as open', () => {
    expect(COMPLAINT_STATUSES.filter(isOpen)).toEqual(['RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED']);
  });
});

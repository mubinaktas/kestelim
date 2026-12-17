import { ballotErrors, percent, QuestionRule, surveyStatus } from './survey-rules';

const q1: QuestionRule = { id: 'q1', kind: 'SINGLE', maxChoices: null, required: true, optionIds: ['a', 'b'] };
const q2: QuestionRule = { id: 'q2', kind: 'MULTI', maxChoices: 2, required: false, optionIds: ['x', 'y', 'z'] };

describe('survey rules', () => {
  it('accepts a valid ballot, optional questions may be skipped', () => {
    expect(ballotErrors([q1, q2], [{ questionId: 'q1', optionIds: ['a'] }])).toEqual([]);
    expect(ballotErrors([q1, q2], [{ questionId: 'q1', optionIds: ['b'] }, { questionId: 'q2', optionIds: ['x', 'z'] }])).toEqual([]);
  });

  it('rejects missing required, two choices on SINGLE, over the limit, foreign or repeated options, unknown questions', () => {
    expect(ballotErrors([q1, q2], [])).toEqual(['q1']);
    expect(ballotErrors([q1], [{ questionId: 'q1', optionIds: ['a', 'b'] }])).toEqual(['q1']);
    expect(ballotErrors([q1, q2], [{ questionId: 'q1', optionIds: ['a'] }, { questionId: 'q2', optionIds: ['x', 'y', 'z'] }])).toEqual(['q2']);
    expect(ballotErrors([q1], [{ questionId: 'q1', optionIds: ['x'] }])).toEqual(['q1']);
    expect(ballotErrors([q2, q1], [{ questionId: 'q1', optionIds: ['a'] }, { questionId: 'q2', optionIds: ['x', 'x'] }])).toEqual(['q2']);
    expect(ballotErrors([q1], [{ questionId: 'q1', optionIds: ['a'] }, { questionId: 'q9', optionIds: ['a'] }])).toEqual(['q9']);
    expect(ballotErrors([q1], [{ questionId: 'q1', optionIds: ['a'] }, { questionId: 'q1', optionIds: ['b'] }])).toEqual(['q1']);
  });

  it('status and percentages', () => {
    const s = { opensAt: new Date('2026-12-10T00:00:00Z'), closesAt: new Date('2026-12-20T00:00:00Z') };
    expect(surveyStatus(s, new Date('2026-12-09T00:00:00Z'))).toBe('UPCOMING');
    expect(surveyStatus(s, new Date('2026-12-15T00:00:00Z'))).toBe('OPEN');
    expect(surveyStatus(s, s.closesAt)).toBe('CLOSED');
    expect(percent(1, 3)).toBe(33.3);
    expect(percent(0, 0)).toBe(0);
  });
});

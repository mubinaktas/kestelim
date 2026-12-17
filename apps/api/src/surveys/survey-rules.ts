/** Pure survey rules (CLAUDE.md §6.7, docs/KARARLAR.md K-087). */

export interface QuestionRule {
  id: string;
  kind: 'SINGLE' | 'MULTI';
  maxChoices: number | null;
  required: boolean;
  optionIds: string[];
}

export interface BallotAnswer {
  questionId: string;
  optionIds: string[];
}

/** Groups smaller than this are not shown per neighborhood (a few votes could identify people). */
export const MIN_GROUP_SIZE = 10;

export type SurveyStatus = 'UPCOMING' | 'OPEN' | 'CLOSED';

export function surveyStatus(s: { opensAt: Date; closesAt: Date }, now: Date): SurveyStatus {
  if (now < s.opensAt) return 'UPCOMING';
  return now < s.closesAt ? 'OPEN' : 'CLOSED';
}

/**
 * Question ids whose answer is invalid: unknown question, unknown/duplicate option, more than one
 * choice on SINGLE, over maxChoices on MULTI, a required question left empty.
 */
export function ballotErrors(questions: QuestionRule[], answers: BallotAnswer[]): string[] {
  const errors = new Set<string>();
  const byId = new Map(questions.map((q) => [q.id, q]));
  const seen = new Set<string>();
  for (const a of answers) {
    const q = byId.get(a.questionId);
    if (!q || seen.has(a.questionId)) {
      errors.add(a.questionId);
      continue;
    }
    seen.add(a.questionId);
    const unique = new Set(a.optionIds);
    const limit = q.kind === 'SINGLE' ? 1 : (q.maxChoices ?? q.optionIds.length);
    if (unique.size !== a.optionIds.length || a.optionIds.some((o) => !q.optionIds.includes(o)) || unique.size > limit) {
      errors.add(q.id);
    }
    if (q.required && unique.size === 0) errors.add(q.id);
  }
  for (const q of questions) if (q.required && !seen.has(q.id)) errors.add(q.id);
  return [...errors];
}

/** Percent of ballots, one decimal (MULTI questions may add up to more than 100). */
export function percent(count: number, ballots: number): number {
  return ballots ? Math.round((count / ballots) * 1000) / 10 : 0;
}

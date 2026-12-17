/** Pure helpers for the Faz 4 content screens (events, map points, waste days, outages, surveys; K-142). */
import { istanbulToIso } from '../pharmacy/shifts.ts';

export type EventState = 'DRAFT' | 'PUBLISHED' | 'CANCELLED' | 'ENDED';

/** An event with no end time counts as over 3 hours after it starts (same assumption as the API's `effectiveEnd`). */
export function eventState(e: { publishedAt: string | null; cancelledAt: string | null; startsAt: string; endsAt: string | null }, now: number = Date.now()): EventState {
  if (e.cancelledAt) return 'CANCELLED';
  if (!e.publishedAt) return 'DRAFT';
  const end = e.endsAt ? Date.parse(e.endsAt) : Date.parse(e.startsAt) + 3 * 3600 * 1000;
  return end <= now ? 'ENDED' : 'PUBLISHED';
}

/** One option per line; blank lines dropped, repeated lines (ignoring case) kept once, order kept. */
export function parseLines(textValue: string): string[] {
  const out: string[] = [];
  for (const raw of textValue.split(/\r?\n/)) {
    const v = raw.trim().replace(/\s+/g, ' ');
    if (v && !out.some((x) => x.toLocaleLowerCase('tr') === v.toLocaleLowerCase('tr'))) out.push(v);
  }
  return out;
}

export type SurveyProblem =
  | 'TITLE'
  | 'DESCRIPTION'
  | 'WINDOW'
  | 'WINDOW_ORDER'
  | 'NO_QUESTIONS'
  | 'TOO_MANY_QUESTIONS'
  | 'QUESTION_TEXT'
  | 'OPTIONS_MIN'
  | 'OPTIONS_MAX'
  | 'MAX_CHOICES';

export type QuestionDraft = { text: string; kind: 'SINGLE' | 'MULTI'; maxChoices: string; required: boolean; optionsText: string };

/** Same limits as the API (surveys.dto.ts): 1-20 questions, 2-10 options each, multi-choice cap within the option count. */
export function checkSurvey(d: { title: string; description: string; opensAt: string | null; closesAt: string | null; questions: QuestionDraft[] }): { problem: SurveyProblem; question?: number } | null {
  if (d.title.trim().length < 3) return { problem: 'TITLE' };
  if (d.description.trim().length < 3) return { problem: 'DESCRIPTION' };
  if (!d.opensAt || !d.closesAt) return { problem: 'WINDOW' };
  if (Date.parse(d.closesAt) <= Date.parse(d.opensAt)) return { problem: 'WINDOW_ORDER' };
  if (!d.questions.length) return { problem: 'NO_QUESTIONS' };
  if (d.questions.length > 20) return { problem: 'TOO_MANY_QUESTIONS' };
  for (const [i, q] of d.questions.entries()) {
    if (q.text.trim().length < 3) return { problem: 'QUESTION_TEXT', question: i };
    const options = parseLines(q.optionsText);
    if (options.length < 2) return { problem: 'OPTIONS_MIN', question: i };
    if (options.length > 10) return { problem: 'OPTIONS_MAX', question: i };
    if (q.kind === 'MULTI' && q.maxChoices.trim()) {
      const n = Number(q.maxChoices);
      if (!Number.isInteger(n) || n < 1 || n > Math.min(10, options.length)) return { problem: 'MAX_CHOICES', question: i };
    }
  }
  return null;
}

/** Body of `POST /admin/surveys` from a validated draft; the window is typed in Türkiye time. */
export function surveyBody(d: { title: string; description: string; neighborhoodIds: string[]; opensAt: string; closesAt: string; resultsPublic: boolean; questions: QuestionDraft[] }) {
  return {
    title: d.title.trim(),
    description: d.description.trim(),
    neighborhoodIds: d.neighborhoodIds,
    opensAt: d.opensAt,
    closesAt: d.closesAt,
    resultsPublic: d.resultsPublic,
    questions: d.questions.map((q) => ({
      text: q.text.trim(),
      kind: q.kind,
      required: q.required,
      ...(q.kind === 'MULTI' && q.maxChoices.trim() ? { maxChoices: Number(q.maxChoices) } : {}),
      options: parseLines(q.optionsText),
    })),
  };
}

/** Date + time inputs → `+03:00` instant, or null. Missing time means the start (`00:00`) or the end (`23:59`) of the day. */
export function istanbulInstant(date: string, time: string, edge: 'start' | 'end'): string | null {
  return istanbulToIso(date, time || (edge === 'start' ? '00:00' : '23:59'));
}

/** Bar width 0-100 for a result row; the API's `percent` is already 0-100 but is clamped defensively. */
export const barWidth = (percent: number): number => Math.max(0, Math.min(100, Math.round(percent)));

export const OUTAGE_STATUS_ORDER = ['ACTIVE', 'PLANNED', 'ENDED', 'RESOLVED'] as const;

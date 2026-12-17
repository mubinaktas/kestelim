import assert from 'node:assert/strict';
import { test } from 'node:test';
import { barWidth, checkSurvey, eventState, istanbulInstant, parseLines, surveyBody, type QuestionDraft } from './faz4.ts';

const NOW = Date.parse('2026-12-17T12:00:00Z');

test('event state: draft, published, cancelled, ended (3 hours when no end time)', () => {
  const base = { publishedAt: '2026-12-01T00:00:00Z', cancelledAt: null, startsAt: '2026-12-20T10:00:00Z', endsAt: null };
  assert.equal(eventState({ ...base, publishedAt: null }, NOW), 'DRAFT');
  assert.equal(eventState(base, NOW), 'PUBLISHED');
  assert.equal(eventState({ ...base, cancelledAt: '2026-12-02T00:00:00Z' }, NOW), 'CANCELLED');
  assert.equal(eventState({ ...base, startsAt: '2026-12-17T08:00:00Z' }, NOW), 'ENDED');
  assert.equal(eventState({ ...base, startsAt: '2026-12-17T10:00:00Z' }, NOW), 'PUBLISHED');
  assert.equal(eventState({ ...base, startsAt: '2026-12-17T10:00:00Z', endsAt: '2026-12-17T13:00:00Z' }, NOW), 'PUBLISHED');
  assert.equal(eventState({ ...base, publishedAt: null, cancelledAt: '2026-12-02T00:00:00Z' }, NOW), 'CANCELLED');
});

test('option lines are trimmed, deduplicated ignoring Turkish case, order kept', () => {
  assert.deepEqual(parseLines('  Park \n\nİstasyon\r\nistasyon\n park '), ['Park', 'İstasyon']);
  assert.deepEqual(parseLines(''), []);
});

const q = (over: Partial<QuestionDraft> = {}): QuestionDraft => ({ text: 'Parkta ne yapılsın?', kind: 'SINGLE', maxChoices: '', required: true, optionsText: 'Oyun alanı\nSpor aleti', ...over });
const base = { title: '[ÖRNEK] Park anketi', description: 'Görüşünüzü paylaşın', opensAt: '2026-12-20T09:00:00+03:00', closesAt: '2026-12-30T09:00:00+03:00', questions: [q()] };

test('survey checks mirror the API limits', () => {
  assert.equal(checkSurvey(base), null);
  assert.equal(checkSurvey({ ...base, title: 'ab' })?.problem, 'TITLE');
  assert.equal(checkSurvey({ ...base, opensAt: null })?.problem, 'WINDOW');
  assert.equal(checkSurvey({ ...base, closesAt: base.opensAt })?.problem, 'WINDOW_ORDER');
  assert.equal(checkSurvey({ ...base, questions: [] })?.problem, 'NO_QUESTIONS');
  assert.deepEqual(checkSurvey({ ...base, questions: [q(), q({ text: 'x' })] }), { problem: 'QUESTION_TEXT', question: 1 });
  assert.deepEqual(checkSurvey({ ...base, questions: [q({ optionsText: 'Tek seçenek\ntek seçenek' })] }), { problem: 'OPTIONS_MIN', question: 0 });
  assert.equal(checkSurvey({ ...base, questions: [q({ optionsText: Array.from({ length: 11 }, (_, i) => `S${i}`).join('\n') })] })?.problem, 'OPTIONS_MAX');
  assert.equal(checkSurvey({ ...base, questions: [q({ kind: 'MULTI', maxChoices: '3' })] })?.problem, 'MAX_CHOICES');
  assert.equal(checkSurvey({ ...base, questions: [q({ kind: 'MULTI', maxChoices: '2' })] }), null);
  assert.equal(checkSurvey({ ...base, questions: Array.from({ length: 21 }, () => q()) })?.problem, 'TOO_MANY_QUESTIONS');
});

test('survey body sends maxChoices only for multi-choice and cleans options', () => {
  const body = surveyBody({ ...base, opensAt: base.opensAt!, closesAt: base.closesAt!, neighborhoodIds: [], resultsPublic: true, questions: [q({ kind: 'MULTI', maxChoices: '2', optionsText: ' A \nB\nB' }), q()] });
  assert.deepEqual(body.questions[0], { text: 'Parkta ne yapılsın?', kind: 'MULTI', required: true, maxChoices: 2, options: ['A', 'B'] });
  assert.equal('maxChoices' in body.questions[1], false);
});

test('instants use Türkiye time with a start-of-day / end-of-day default', () => {
  assert.equal(istanbulInstant('2026-12-20', '', 'start'), '2026-12-20T00:00:00+03:00');
  assert.equal(istanbulInstant('2026-12-20', '', 'end'), '2026-12-20T23:59:00+03:00');
  assert.equal(istanbulInstant('', '', 'start'), null);
});

test('result bar width is clamped', () => {
  assert.equal(barWidth(42.4), 42);
  assert.equal(barWidth(140), 100);
  assert.equal(barWidth(-3), 0);
});

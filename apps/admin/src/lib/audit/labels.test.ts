import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ACTION_LABELS, actionLabel, ENTITY_LABELS, options } from './labels.ts';

const API = join(import.meta.dirname, '../../../../api/src');
const source = (readdirSync(API, { recursive: true }) as string[])
  .filter((f) => f.endsWith('.ts') && !f.includes('generated') && !f.includes('spec') && !f.includes('testing'))
  .map((f) => readFileSync(join(API, f), 'utf8'))
  .join('\n');

/** The codes the API writes: `action: '…'`, `action: x ? '…' : '…'` and `audit(…, actor, '…'` or `entry(actor, '…', kind`. */
const written = (lines: RegExp, code: RegExp) => new Set([...source.matchAll(lines)].flatMap((m) => [...m[0].matchAll(code)].map((c) => c[1]!)));

test('every action the API writes to the log has Turkish words', () => {
  const codes = written(/\baction: [^\n]*|\b(?:audit|entry)\((?:tx, )?actor, [^\n]*/g, /'([A-Z][A-Z0-9]*_[A-Z0-9_]+)'/g);
  assert.ok(codes.has('DUTY_SHIFT_SAVED') && codes.has('EVENT_PUBLISHED') && codes.has('STAFF_CREATED'));
  assert.ok(codes.size > 100, `only ${codes.size} found`);
  assert.deepEqual([...codes].filter((c) => !(c in ACTION_LABELS)), []);
});

test('every kind of record in the log has Turkish words', () => {
  const kinds = written(/\baction: [^\n]*\bentity: '[^\n]*|\bentry\(actor, [^\n]*/g, /(?:entity: |[A-Z]', )'([a-z_]+)'/g);
  assert.ok(kinds.has('pharmacy_duty_day'));
  assert.ok(kinds.size > 15, `only ${kinds.size} found`);
  assert.deepEqual([...kinds].filter((k) => !(k in ENTITY_LABELS)), []);
});

test('an unknown code is shown as it is and stays chosen in the filter', () => {
  assert.equal(actionLabel('NEW_THING'), 'NEW_THING');
  assert.equal(options(ACTION_LABELS, 'NEW_THING')[0]![0], 'NEW_THING');
  assert.equal(options(ACTION_LABELS, 'STAFF_CREATED').length, Object.keys(ACTION_LABELS).length);
});

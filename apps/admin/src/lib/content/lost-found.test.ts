import assert from 'node:assert/strict';
import { test } from 'node:test';
import { actionsFor, maskPhone, openReports, parseView, rejectReasonOk, viewQuery } from './lost-found.ts';

test('unknown tab falls back to the review queue', () => {
  assert.equal(parseView(undefined), 'queue');
  assert.equal(parseView('nope'), 'queue');
  assert.equal(parseView('reported'), 'reported');
});

test('each tab maps to the API filter', () => {
  assert.deepEqual(viewQuery('queue'), { status: 'PENDING_REVIEW' });
  assert.deepEqual(viewQuery('reported'), { status: 'PUBLISHED', reported: 'true' });
  assert.deepEqual(viewQuery('closed'), { status: 'CLOSED' });
});

test('actions follow the API state checks', () => {
  assert.deepEqual(actionsFor({ status: 'PENDING_REVIEW', openReportCount: 3 }), ['approve', 'reject', 'remove']);
  assert.deepEqual(actionsFor({ status: 'PUBLISHED', openReportCount: 0 }), ['remove']);
  assert.deepEqual(actionsFor({ status: 'PUBLISHED', openReportCount: 2 }), ['dismissReports', 'remove']);
  assert.deepEqual(actionsFor({ status: 'REJECTED', openReportCount: 0 }), []);
  assert.deepEqual(actionsFor({ status: 'CLOSED', openReportCount: 0 }), []);
});

test('rejection reason: 3-300 characters after trimming', () => {
  assert.equal(rejectReasonOk('  ab '), false);
  assert.equal(rejectReasonOk('abc'), true);
  assert.equal(rejectReasonOk('x'.repeat(301)), false);
});

test('open reports only, newest first', () => {
  const r = openReports([
    { reason: 'SPAM', note: null, createdAt: '2026-12-01T10:00:00Z', reviewedAt: null },
    { reason: 'SCAM', note: null, createdAt: '2026-12-02T10:00:00Z', reviewedAt: null },
    { reason: 'OTHER', note: null, createdAt: '2026-12-03T10:00:00Z', reviewedAt: '2026-12-03T11:00:00Z' },
  ]);
  assert.deepEqual(r.map((x) => x.reason), ['SCAM', 'SPAM']);
});

test('phone is masked except the last two digits', () => {
  assert.equal(maskPhone('+905321234567'), '••••••••••67');
  assert.equal(maskPhone('12'), '••');
});

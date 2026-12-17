import assert from 'node:assert/strict';
import { test } from 'node:test';
import { duration, onBehalfProblems, percent, photoProblem, reportRange } from './tools.ts';

const ok = { categoryId: 'c', title: 'Çukur var', description: 'Kaldırımda büyük çukur', contactName: '', contactPhone: '0532 123 45 67' };

test('on-behalf entry: API lengths, a way to call back', () => {
  assert.deepEqual(onBehalfProblems(ok), []);
  assert.deepEqual(onBehalfProblems({ ...ok, categoryId: '', title: 'abc', description: 'kısa' }), ['CATEGORY', 'TITLE', 'DESCRIPTION']);
  assert.deepEqual(onBehalfProblems({ ...ok, contactPhone: '' }), ['CONTACT']);
  assert.deepEqual(onBehalfProblems({ ...ok, contactPhone: '', contactName: 'Ayşe' }), []);
  assert.deepEqual(onBehalfProblems({ ...ok, contactPhone: '12345' }), ['PHONE']);
  assert.deepEqual(onBehalfProblems({ ...ok, contactPhone: '(0224) 372 00 00' }), [], 'landline for call-backs');
});

test('photos: 1–5 images, ≤ 8 MB each', () => {
  const img = { size: 1000, type: 'image/jpeg' };
  assert.equal(photoProblem([img]), null);
  assert.equal(photoProblem([]), 'NONE');
  assert.equal(photoProblem(Array(6).fill(img)), 'TOO_MANY');
  assert.equal(photoProblem([{ size: 1000, type: 'application/pdf' }]), 'NOT_IMAGE');
  assert.equal(photoProblem([{ size: 9 * 1024 * 1024, type: 'image/png' }]), 'TOO_BIG');
});

test('report range: default 30 days, no future end, at most 366 days', () => {
  assert.deepEqual(reportRange('', '', '2026-12-11'), { from: '2026-11-12', to: '2026-12-11' });
  assert.deepEqual(reportRange('2026-12-01', '2027-01-01', '2026-12-11'), { from: '2026-12-01', to: '2026-12-11' });
  assert.deepEqual(reportRange('2026-12-10', '2026-12-05', '2026-12-11'), { from: '2026-11-06', to: '2026-12-05' });
  assert.deepEqual(reportRange('2020-01-01', '2026-12-11', '2026-12-11'), { from: '2025-12-11', to: '2026-12-11' });
});

test('percent and duration in Turkish style', () => {
  assert.equal(percent(0.873), '%87');
  assert.equal(percent(null), '—');
  assert.equal(duration(53.4), '2 gün 5 sa');
  assert.equal(duration(5), '5 sa');
  assert.equal(duration(0.25), '15 dk');
  assert.equal(duration(null), '—');
});

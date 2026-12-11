import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filtersToApi, filtersToSearch, formatPhone, needsMessage, nextStatuses, normalizeTrackingNo, pageCount, parseFilters, slaState } from './inbox.ts';

const CAT = '0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';

test('workflow mirrors the API: terminal states offer nothing, RESOLVED can go back to work', () => {
  assert.deepEqual(nextStatuses('RECEIVED'), ['TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'REJECTED']);
  assert.deepEqual(nextStatuses('RESOLVED'), ['CLOSED', 'IN_PROGRESS']);
  assert.deepEqual(nextStatuses('CLOSED'), []);
  assert.deepEqual(nextStatuses('REJECTED'), []);
  assert.equal(needsMessage('RESOLVED'), true);
  assert.equal(needsMessage('REJECTED'), true);
  assert.equal(needsMessage('IN_PROGRESS'), false);
});

test('filters: unknown values dropped; moderation views only for managers', () => {
  const sp = { moderation: 'FLAGGED', status: 'NOPE', priority: 'HIGH', category: CAT, neighborhood: 'x', sla: '1', q: '  KST-2026  ', page: '3' };
  assert.deepEqual(parseFilters(sp, { manager: true }), { moderation: 'FLAGGED', priority: 'HIGH', categoryId: CAT, slaBreached: true, q: 'KST-2026', page: 3 });
  assert.equal(parseFilters(sp, { manager: false }).moderation, 'VISIBLE');
  assert.equal(parseFilters({ page: '-1' }, { manager: false }).page, 1);
});

test('filters round-trip to the address bar and to the API query', () => {
  const f = parseFilters({ status: 'RECEIVED', sla: '1', q: 'çukur' }, { manager: false });
  assert.equal(filtersToSearch(f), '?status=RECEIVED&sla=1&q=%C3%A7ukur');
  assert.equal(filtersToSearch(f, { page: 2 }), '?status=RECEIVED&sla=1&q=%C3%A7ukur&page=2');
  assert.equal(filtersToSearch(parseFilters({}, { manager: false })), '');
  assert.deepEqual(filtersToApi(f), {
    moderation: 'VISIBLE', status: 'RECEIVED', categoryId: undefined, neighborhoodId: undefined, priority: undefined, slaBreached: true, q: 'çukur', page: 1, pageSize: 25,
  });
});

test('SLA: hours left / over for open work, nothing for closed', () => {
  const now = Date.parse('2026-12-11T10:00:00Z');
  assert.deepEqual(slaState({ status: 'RECEIVED', slaDueAt: '2026-12-11T07:30:00Z' }, now), { kind: 'breached', hours: 3 });
  assert.deepEqual(slaState({ status: 'IN_PROGRESS', slaDueAt: '2026-12-11T10:10:00Z' }, now), { kind: 'due', hours: 1, soon: true });
  assert.deepEqual(slaState({ status: 'REOPENED', slaDueAt: '2026-12-14T10:00:00Z' }, now), { kind: 'due', hours: 72, soon: false });
  assert.deepEqual(slaState({ status: 'RESOLVED', slaDueAt: '2026-12-01T00:00:00Z' }, now), { kind: 'none' });
});

test('tracking number as typed → canonical', () => {
  assert.equal(normalizeTrackingNo('kst-2026-123'), 'KST-2026-000123');
  assert.equal(normalizeTrackingNo(' KST 2026 000123 '), 'KST-2026-000123');
  assert.equal(normalizeTrackingNo('2026-123'), null);
});

test('pages and phone formatting', () => {
  assert.equal(pageCount(0, 25), 1);
  assert.equal(pageCount(51, 25), 3);
  assert.equal(formatPhone('+905551234567'), '0555 123 45 67');
  assert.equal(formatPhone('+442071234567'), '+442071234567');
  assert.equal(formatPhone(null), '');
});

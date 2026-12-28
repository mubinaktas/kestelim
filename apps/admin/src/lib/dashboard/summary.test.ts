import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attention, canSeeSummary, formatAverage, noShowShare, topRows, type DashboardSummary } from './summary.ts';

const base: DashboardSummary = {
  date: '2026-12-17',
  generatedAt: '2026-12-17T08:00:00.000Z',
  scope: 'OWN_UNITS',
  appointments: { total: 10, booked: 4, completed: 4, noShow: 1, cancelled: 1 },
  complaints: { receivedToday: 3, open: 12, slaOverdue: 2, awaitingModeration: 1 },
  satisfaction: { last30DaysAverage: 4.25, ratings: 8 },
};

test('every staff role except the content editor sees the summary (API role list)', () => {
  for (const r of ['STAFF', 'UNIT_MANAGER', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN']) assert.equal(canSeeSummary(r), true, r);
  for (const r of ['CONTENT_EDITOR', 'CITIZEN', '']) assert.equal(canSeeSummary(r), false, r);
});

test('attention lists overdue first; moderation only for managers; nothing when all is zero', () => {
  assert.deepEqual(attention(base, { manager: true }), [{ key: 'slaOverdue', count: 2 }, { key: 'awaitingModeration', count: 1 }]);
  assert.deepEqual(attention(base, { manager: false }), [{ key: 'slaOverdue', count: 2 }]);
  assert.deepEqual(attention({ ...base, complaints: { ...base.complaints, slaOverdue: 0, awaitingModeration: 0 } }, { manager: true }), []);
});

test('average uses a decimal comma and is null without ratings', () => {
  assert.equal(formatAverage(4.3), '4,3');
  assert.equal(formatAverage(5), '5,0');
  assert.equal(formatAverage(null), null);
});

test('no-show share counts only appointments that were decided', () => {
  assert.equal(noShowShare(base.appointments), 20);
  assert.equal(noShowShare({ total: 3, booked: 3, completed: 0, noShow: 0, cancelled: 0 }), null);
});

test('top rows: largest first, measured against the longest, nameless rows get a word', () => {
  const rows = [
    { id: 'a', name: 'Yol', count: 40 },
    { id: null, name: null, count: 80 },
    { id: 'b', name: 'Park', count: 0 },
    { id: 'c', name: 'Işık', count: 1 },
  ];
  assert.deepEqual(topRows(rows, 'Belirtilmemiş', 2), [
    { name: 'Belirtilmemiş', count: 80, width: 100 },
    { name: 'Yol', count: 40, width: 50 },
  ]);
  assert.equal(topRows(rows, '-').at(-1)?.width, 3, 'a small number still has a visible bar');
  assert.deepEqual(topRows([], '-'), []);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { busiestHours, hourLabel, pct, ratingLabel, reportQuery, shiftAnchor, starShares } from './appointments.ts';

const TODAY = '2026-12-18';

test('week / month query keeps a valid anchor day, otherwise today', () => {
  assert.deepEqual(reportQuery({ period: 'month', date: '2026-11-05', from: '', to: '', unitId: '' }, TODAY), { query: { period: 'month', date: '2026-11-05' }, period: 'month', fixed: false });
  assert.deepEqual(reportQuery({ period: 'x', date: '2026-02-30', from: '', to: '', unitId: 'u1' }, TODAY), { query: { period: 'week', date: TODAY, unitId: 'u1' }, period: 'week', fixed: false });
});

test('custom range: both days, in order, at most 366 days; otherwise this week with a note', () => {
  assert.deepEqual(reportQuery({ period: 'custom', date: '', from: '2026-01-01', to: '2026-12-31', unitId: '' }, TODAY).query, { from: '2026-01-01', to: '2026-12-31' });
  assert.equal(reportQuery({ period: 'custom', date: '', from: '2025-01-01', to: '2026-12-31', unitId: '' }, TODAY).fixed, true);
  assert.equal(reportQuery({ period: 'custom', date: '', from: '2026-12-10', to: '2026-12-01', unitId: '' }, TODAY).fixed, true);
  assert.equal(reportQuery({ period: 'custom', date: '', from: '', to: '2026-12-01', unitId: '' }, TODAY).fixed, true);
});

test('previous / next anchor', () => {
  assert.equal(shiftAnchor('week', '2026-12-18', -1), '2026-12-11');
  assert.equal(shiftAnchor('month', '2026-12-18', 1), '2027-01-01');
  assert.equal(shiftAnchor('month', '2026-01-31', -1), '2025-12-01');
});

test('formatting', () => {
  assert.equal(pct(86.6), '%87');
  assert.equal(pct(null), '—');
  assert.equal(hourLabel(9), '09:00–10:00');
  assert.equal(hourLabel(23), '23:00–00:00');
  assert.equal(ratingLabel(4.25), '4,3');
  assert.equal(ratingLabel(null), '—');
});

test('busiest hours: by total use, ties in clock order, empty hours dropped', () => {
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, appointments: 0, libraryReservations: 0 }));
  hours[10] = { hour: 10, appointments: 5, libraryReservations: 1 };
  hours[9] = { hour: 9, appointments: 2, libraryReservations: 4 };
  hours[14] = { hour: 14, appointments: 1, libraryReservations: 0 };
  assert.deepEqual(busiestHours(hours, 2).map((h) => h.hour), [9, 10]);
  assert.equal(busiestHours(hours).length, 3);
});

test('star shares', () => {
  assert.deepEqual(starShares({ '5': 3, '4': 1, '1': 0 }).slice(0, 2), [{ star: 5, count: 3, share: 75 }, { star: 4, count: 1, share: 25 }]);
  assert.equal(starShares({}).every((s) => s.share === 0), true);
});

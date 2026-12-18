import assert from 'node:assert/strict';
import { test } from 'node:test';
import { axisLabel, chartX, chartY, CHART, fewRatings, periodLabel, segments, trendQuery, windowScore, type TrendPeriod } from './satisfaction.ts';

const s = (count: number, avg: number | null) => ({ count, avg });
const p = (from: string, to: string, c: [number, number | null], a: [number, number | null] = [0, null], l: [number, number | null] = [0, null]): TrendPeriod => ({
  from,
  to,
  complaints: s(...c),
  appointments: s(...a),
  library: s(...l),
});

test('trendQuery: defaults to the API defaults and keeps a unit id', () => {
  assert.deepEqual(trendQuery({ trend: '', n: '', unitId: '' }), { period: 'month', count: 6, query: { period: 'month', count: '6' } });
  assert.deepEqual(trendQuery({ trend: 'week', n: '12', unitId: 'u-1' }).query, { period: 'week', count: '12', unitId: 'u-1' });
  assert.equal(trendQuery({ trend: 'year', n: '99', unitId: '' }).count, 6);
  assert.equal(trendQuery({ trend: 'week', n: '0', unitId: '' }).count, 6);
  assert.equal(trendQuery({ trend: 'week', n: '2.5', unitId: '' }).count, 6);
  assert.equal(trendQuery({ trend: 'month', n: '1', unitId: 'a b' }).query.unitId, undefined, 'odd ids are not passed on');
});

test('periodLabel / axisLabel: Turkish month names, week ranges with the year of their last day', () => {
  assert.equal(periodLabel({ from: '2026-12-01', to: '2026-12-31' }, 'month'), 'Aralık 2026');
  assert.equal(periodLabel({ from: '2026-12-28', to: '2027-01-03' }, 'week'), '28.12–03.01.2027');
  assert.equal(axisLabel({ from: '2026-02-01' }, 'month'), 'Şub');
  assert.equal(axisLabel({ from: '2026-12-28' }, 'week'), '28.12');
});

test('fewRatings: 1–4 ratings are flagged, none and 5+ are not', () => {
  assert.equal(fewRatings(s(0, null)), false);
  assert.equal(fewRatings(s(4, 3)), true);
  assert.equal(fewRatings(s(5, 3)), false);
});

test('chart scale: 5 is at the top, 1 at the bottom, periods spread edge to edge', () => {
  assert.equal(chartY(5), CHART.top);
  assert.equal(chartY(1), CHART.height - CHART.bottom);
  assert.equal(chartX(0, 3), CHART.left);
  assert.equal(chartX(2, 3), CHART.width - CHART.right);
  assert.equal(chartX(0, 1), CHART.left + (CHART.width - CHART.left - CHART.right) / 2, 'a single period sits in the middle');
});

test('segments: a period with no ratings breaks the line instead of interpolating', () => {
  const periods = [p('2026-09-01', '2026-09-30', [2, 4]), p('2026-10-01', '2026-10-31', [0, null]), p('2026-11-01', '2026-11-30', [3, 3]), p('2026-12-01', '2026-12-31', [1, 5])];
  const segs = segments(periods, 'complaints');
  assert.deepEqual(segs.map((g) => g.map((pt) => pt.i)), [[0], [2, 3]]);
  assert.deepEqual(segments(periods, 'library'), []);
});

test('windowScore: weighted by the number of ratings', () => {
  const periods = [p('2026-11-01', '2026-11-30', [1, 2]), p('2026-12-01', '2026-12-31', [3, 4])];
  assert.deepEqual(windowScore(periods, 'complaints'), { count: 4, avg: 3.5 });
  assert.deepEqual(windowScore(periods, 'appointments'), { count: 0, avg: null });
});

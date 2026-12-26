import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { applyFilter, cluster, countHoods, fit, hoodAt, hoodKey, NO_FILTER, parseBase, parseHood, parseStreet, place, project, steps, zoomAt, type MapItem } from './map.ts';

const city = join(import.meta.dirname, '..', '..', '..', 'public', 'city');
const names = JSON.parse(readFileSync(join(city, 'names.json'), 'utf8')) as { hoods: string[]; streets: string[] };
const hoods = names.hoods.map(parseHood);

const item = (o: Partial<MapItem>): MapItem => ({
  id: 'c', trackingNo: 'KST-2026-000001', title: '[ÖRNEK]', status: 'RECEIVED', priority: 'NORMAL', categoryId: 'k1', categoryName: null, unitId: null, unitName: null,
  neighborhoodId: null, neighborhoodName: null, lat: null, lng: null, supportCount: 0, slaDueAt: '2026-12-01T00:00:00Z', overdue: false, createdAt: '2026-11-01T00:00:00Z', ...o,
});
const spot = (name: string) => {
  const { label } = hoods.find((h) => h.name === name)!;
  return { lat: 40.33 - label.y / 55_525, lng: 29.18 + label.x / 42_505 };
};

describe('complaint map', () => {
  test('reads the city map files of the mobile app', () => {
    const base = parseBase(readFileSync(join(city, 'base.txt'), 'utf8'));
    assert.ok(base.get('b')!.length > 12_000, 'buildings');
    assert.ok(base.get('N')!.length > 500, 'streets');
    const all = [...base.values()].flat();
    assert.ok(all.every((s) => s.box.left > -4000 && s.box.right < 17_000 && s.box.top > -4000 && s.box.bottom < 20_000), 'every shape is in or near Kestel');
    assert.equal(hoods.length, 37);
    assert.ok(hoods.every((h) => hoodAt(hoods, h.label)?.name === h.name), 'every label lies in its own neighbourhood');
    assert.ok(names.streets.map(parseStreet).every((s) => s.name && s.length >= 0));
  });

  test('the marked place wins over the filed neighbourhood; names match in any spelling', () => {
    assert.equal(hoodKey('KALE Mahallesi'), hoodKey('[ÖRNEK] Kale'));
    const [marked, filed, unknown, none] = place(
      [item({ ...spot('Kale'), neighborhoodName: 'Aksu' }), item({ neighborhoodName: 'Aksu Mahallesi' }), item({ neighborhoodName: '[ÖRNEK] Yok' }), item({})],
      hoods,
    );
    assert.deepEqual([marked.hood, filed.hood, unknown.hood, none.hood], ['Kale', 'Aksu', '[ÖRNEK] Yok', null]);
    assert.equal(filed.at, null);
  });

  test('counts, filters and states', () => {
    const all = place([item({ neighborhoodName: 'Aksu', overdue: true }), item({ neighborhoodName: 'Aksu', status: 'RESOLVED', priority: 'HIGH' }), item({ neighborhoodName: 'Kale' }), item({})], hoods);
    assert.deepEqual(countHoods(all), [
      { name: 'Aksu', total: 2, open: 1, overdue: 1 },
      { name: 'Kale', total: 1, open: 1, overdue: 0 },
      { name: null, total: 1, open: 1, overdue: 0 },
    ]);
    assert.equal(applyFilter(all, { ...NO_FILTER, state: 'done' }).length, 1);
    assert.equal(applyFilter(all, { ...NO_FILTER, hood: 'Aksu', priority: 'HIGH' }).length, 1);
    assert.equal(applyFilter(all, NO_FILTER).length, 4);
  });

  test('near complaints share a mark until the map is closer; the overdue one leads', () => {
    const a = spot('Kale');
    const all = place([item({ ...a, status: 'CLOSED' }), item({ ...a, lng: a.lng + 0.001, overdue: true }), item({})], hoods);
    const far = cluster(all, 0.1);
    assert.equal(far.length, 1);
    assert.equal(far[0].items[0].state, 'overdue');
    assert.equal(cluster(all, 4).length, 2);
  });

  test('zooming keeps the place under the pointer; fit shows the whole box', () => {
    const c = { x: 100, y: 200, zoom: 1 };
    const z = zoomAt(c, 2, 50, -30);
    assert.ok(Math.abs(z.x + 50 / z.zoom - 150) < 1e-9 && Math.abs(z.y - 30 / z.zoom - 170) < 1e-9);
    assert.equal(zoomAt(c, 1e9).zoom, 12);
    const f = fit({ left: 0, top: 0, right: 1000, bottom: 100 }, 500, 500);
    assert.ok(1000 * f.zoom <= 500 && f.x === 500 && f.y === 50);
    assert.deepEqual(steps(3), [1, 2, 3]);
    assert.deepEqual(steps(50), [10, 20, 30, 40, 50]);
    assert.deepEqual(steps(0), []);
  });

  test('coordinates match the mobile map', () => {
    assert.deepEqual(project(40.33, 29.18), { x: 0, y: 0 });
    assert.ok(Math.abs(project(40.32, 29.18).y - 555.25) < 1e-6);
  });
});

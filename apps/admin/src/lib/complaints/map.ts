/**
 * The complaint map's arithmetic (K-255), free of any drawing. The ground is the mobile app's city map
 * (scripts/admin-map-data.mjs): units of two metres, y grows to the south. Keep the numbers in step with CityMap.kt.
 */
import { isOpen, type ComplaintPriority, type ComplaintStatus } from './inbox.ts';

export type MapItem = {
  id: string;
  trackingNo: string;
  title: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  categoryId: string;
  categoryName: string | null;
  unitId: string | null;
  unitName: string | null;
  neighborhoodId: string | null;
  neighborhoodName: string | null;
  lat: number | null;
  lng: number | null;
  supportCount: number;
  slaDueAt: string;
  overdue: boolean;
  createdAt: string;
};
export type ComplaintMapData = { from: string; to: string; truncated: boolean; items: MapItem[] };

export type Point = { x: number; y: number };
const WEST = 29.18;
const NORTH = 40.33;
const PER_LNG = 42_505;
const PER_LAT = 55_525;
export const METRES = 2;
export const project = (lat: number, lng: number): Point => ({ x: (lng - WEST) * PER_LNG, y: (NORTH - lat) * PER_LAT });

export type Hood = { name: string; label: Point; rings: Point[][]; box: Box };
export type Street = { name: string; line: Point[]; length: number };
export type Box = { left: number; top: number; right: number; bottom: number };

/** "x,y dx,dy dx,dy": the first pair is a place, every further one a step from the pair before it. */
export function line(text: string): Point[] {
  let x = 0;
  let y = 0;
  return text.split(' ').map((pair) => {
    const [dx, dy] = pair.split(',').map(Number);
    x += dx;
    y += dy;
    return { x, y };
  });
}

export function boxOf(points: Point[]): Box {
  const b = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const p of points) {
    if (p.x < b.left) b.left = p.x;
    if (p.x > b.right) b.right = p.x;
    if (p.y < b.top) b.top = p.y;
    if (p.y > b.bottom) b.bottom = p.y;
  }
  return b;
}

export function parseHood(row: string): Hood {
  const [name, , label, rings] = row.split('|');
  const lines = rings.split('/').map(line);
  return { name, label: line(label)[0], rings: lines, box: boxOf(lines.flat()) };
}

export function parseStreet(row: string): Street {
  const [, name, parts] = row.split('|');
  const measured = parts
    .split('/')
    .filter(Boolean)
    .map(line)
    .map((l) => ({ l, length: l.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - l[i].x, p.y - l[i].y), 0) }));
  const longest = measured.reduce((a, b) => (b.length > a.length ? b : a));
  return { name, line: longest.l, length: longest.length };
}

export type Shape = { rings: Point[][]; box: Box };

/** base.txt: one shape a line, its kind and then its rings as encoded polylines in quarters of a unit. */
export function parseBase(text: string): Map<string, Shape[]> {
  const kinds = new Map<string, Shape[]>();
  for (const row of text.split('\n')) {
    if (row.length < 2) continue;
    const rings = row.slice(1).trimEnd().split(' ').map(decode);
    const shape = { rings, box: boxOf(rings[0]) };
    const list = kinds.get(row[0]);
    if (list) list.push(shape);
    else kinds.set(row[0], [shape]);
  }
  return kinds;
}

function decode(text: string): Point[] {
  const out: Point[] = [];
  const sum = [0, 0];
  let at = 0;
  let n = 0;
  while (at < text.length) {
    let value = 0;
    let shift = 0;
    let c: number;
    do {
      c = text.charCodeAt(at++) - 63;
      value |= (c & 31) << shift;
      shift += 5;
    } while (c >= 32);
    sum[n % 2] += value & 1 ? ~(value >> 1) : value >> 1;
    if (n % 2 === 1) out.push({ x: sum[0] / 4, y: sum[1] / 4 });
    n++;
  }
  return out;
}

export function hoodAt(hoods: Hood[], p: Point): Hood | undefined {
  return hoods.find((h) => p.x >= h.box.left && p.x <= h.box.right && p.y >= h.box.top && p.y <= h.box.bottom && h.rings.some((r) => inside(r, p)));
}

function inside(ring: Point[], p: Point): boolean {
  let odd = false;
  let b = ring[ring.length - 1];
  for (const a of ring) {
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) odd = !odd;
    b = a;
  }
  return odd;
}

/** "Kale Mahallesi" and "KALE" are the same neighbourhood. */
export function hoodKey(name: string): string {
  return name
    .replace('[ÖRNEK]', '')
    .trim()
    .toLocaleLowerCase('tr')
    .replace(/\s+(mahallesi|mah\.?)$/, '')
    .replace(/\s+/g, ' ');
}

/** What the colour and shape on the map say. */
export type MapState = 'overdue' | 'open' | 'done';
export const MAP_STATES: readonly MapState[] = ['overdue', 'open', 'done'];
export const stateOf = (c: Pick<MapItem, 'status' | 'overdue'>): MapState => (!isOpen(c.status) ? 'done' : c.overdue ? 'overdue' : 'open');

export type MapFilter = { state: '' | MapState; categoryId: string; unitId: string; priority: string; hood: string };
export const NO_FILTER: MapFilter = { state: '', categoryId: '', unitId: '', priority: '', hood: '' };

export type Placed = MapItem & { at: Point | null; hood: string | null; state: MapState };

/** Where each complaint is: the marked place, and its neighbourhood by that place or, without one, as it was filed. */
export function place(items: MapItem[], hoods: Hood[]): Placed[] {
  const byKey = new Map(hoods.map((h) => [hoodKey(h.name), h.name]));
  return items.map((c) => {
    const at = c.lat !== null && c.lng !== null ? project(c.lat, c.lng) : null;
    const filed = c.neighborhoodName ? (byKey.get(hoodKey(c.neighborhoodName)) ?? c.neighborhoodName) : null;
    return { ...c, at, hood: (at && hoodAt(hoods, at)?.name) || filed, state: stateOf(c) };
  });
}

export function applyFilter(items: Placed[], f: MapFilter): Placed[] {
  return items.filter(
    (c) =>
      (!f.state || c.state === f.state) &&
      (!f.categoryId || c.categoryId === f.categoryId) &&
      (!f.unitId || c.unitId === f.unitId) &&
      (!f.priority || c.priority === f.priority) &&
      (!f.hood || c.hood === f.hood),
  );
}

export type HoodCount = { name: string | null; total: number; open: number; overdue: number };

/** Most complaints first; `null` collects those without any place. `open` includes the overdue ones. */
export function countHoods(items: Placed[]): HoodCount[] {
  const counts = new Map<string | null, HoodCount>();
  for (const c of items) {
    const row = counts.get(c.hood) ?? { name: c.hood, total: 0, open: 0, overdue: 0 };
    row.total++;
    if (c.state !== 'done') row.open++;
    if (c.state === 'overdue') row.overdue++;
    counts.set(c.hood, row);
  }
  return [...counts.values()].sort((a, b) => Number(a.name === null) - Number(b.name === null) || b.total - a.total || (a.name ?? '').localeCompare(b.name ?? '', 'tr'));
}

export type Cluster = { x: number; y: number; items: Placed[] };

/** Complaints closer than `reach` screen pixels are one mark; the most urgent state leads the list. */
export function cluster(items: Placed[], zoom: number, reach = 30): Cluster[] {
  const cell = reach / zoom;
  const grid = new Map<string, Cluster[]>();
  const all: Cluster[] = [];
  for (const c of items) {
    if (!c.at) continue;
    const gx = Math.floor(c.at.x / cell);
    const gy = Math.floor(c.at.y / cell);
    let home: Cluster | undefined;
    for (let i = -1; i <= 1 && !home; i++)
      for (let j = -1; j <= 1 && !home; j++) home = grid.get(`${gx + i},${gy + j}`)?.find((k) => Math.hypot(k.x - c.at!.x, k.y - c.at!.y) < cell);
    if (home) home.items.push(c);
    else {
      const k = { x: c.at.x, y: c.at.y, items: [c] };
      all.push(k);
      const key = `${gx},${gy}`;
      grid.set(key, [...(grid.get(key) ?? []), k]);
    }
  }
  for (const k of all) k.items.sort((a, b) => MAP_STATES.indexOf(a.state) - MAP_STATES.indexOf(b.state));
  return all;
}

/** Upper ends of at most five even steps from 1 to `max`, for the neighbourhood colours and their legend. */
export function steps(max: number, count = 5): number[] {
  const n = Math.min(count, max);
  return Array.from({ length: n }, (_, i) => Math.ceil((max * (i + 1)) / n));
}

export type Camera = { x: number; y: number; zoom: number };
export const MIN_ZOOM = 0.02;
export const MAX_ZOOM = 12;

/** Zooms by `factor` and keeps the place under (sx, sy) where it is; (sx, sy) are pixels from the middle of the map. */
export function zoomAt(c: Camera, factor: number, sx = 0, sy = 0): Camera {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, c.zoom * factor));
  return { zoom, x: c.x + sx / c.zoom - sx / zoom, y: c.y + sy / c.zoom - sy / zoom };
}

/** The camera that shows all of `box`. */
export function fit(box: Box, width: number, height: number, max = 3): Camera {
  const zoom = Math.min(max, Math.max(MIN_ZOOM, 0.86 * Math.min(width / Math.max(1, box.right - box.left), height / Math.max(1, box.bottom - box.top))));
  return { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2, zoom };
}

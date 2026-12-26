import { METRES, type Box, type Camera, type Hood, type Point, type Shape, type Street } from '@/lib/complaints/map';

/** Colours and widths follow the mobile map (MapTiles.kt). The map stays light in dark mode, as maps on paper do. */
const LAND = '#f4f2ec';
const FILLS: [string, string][] = [
  ['C', '#ebf0d9'], ['G', '#e3eed1'], ['S', '#dce9cb'], ['F', '#c8e2bb'], ['t', '#edeae3'], ['i', '#e5e4ec'], ['o', '#e6efd2'], ['s', '#d9e8c9'],
  ['f', '#c5e0b8'], ['q', '#e0d9ce'], ['g', '#c3e6b2'], ['c', '#cbdcc4'], ['p', '#aeddb0'],
];
const RELIEF = { left: 220.6, top: 381.6, step: 12 };

type Chunk = { box: Box; path: Path2D };
export type City = { chunks: Map<string, Chunk[]>; hoods: Hood[]; outlines: Map<string, Path2D>; outside: Path2D; streets: Street[]; relief: HTMLImageElement | null };

function trace(path: Path2D, line: Point[], close: boolean) {
  line.forEach((p, i) => (i ? path.lineTo(p.x, p.y) : path.moveTo(p.x, p.y)));
  if (close) path.closePath();
}

/** Shapes that lie together become one path, drawn or left out as one. */
export function buildCity(base: Map<string, Shape[]>, hoods: Hood[], streets: Street[], relief: HTMLImageElement | null): City {
  const chunks = new Map<string, Chunk[]>();
  for (const [kind, shapes] of base) {
    const cell = kind === 'b' ? 250 : 900;
    const closed = kind === 'b' || kind === 'w' || FILLS.some(([k]) => k === kind);
    const cells = new Map<string, Chunk>();
    for (const s of shapes) {
      const key = `${Math.floor((s.box.left + s.box.right) / 2 / cell)},${Math.floor((s.box.top + s.box.bottom) / 2 / cell)}`;
      let c = cells.get(key);
      if (!c) cells.set(key, (c = { box: { ...s.box }, path: new Path2D() }));
      c.box = { left: Math.min(c.box.left, s.box.left), top: Math.min(c.box.top, s.box.top), right: Math.max(c.box.right, s.box.right), bottom: Math.max(c.box.bottom, s.box.bottom) };
      for (const r of s.rings) trace(c.path, r, closed);
    }
    chunks.set(kind, [...cells.values()]);
  }
  const outside = new Path2D();
  outside.rect(-20_000, -20_000, 60_000, 60_000);
  const outlines = new Map<string, Path2D>();
  for (const h of hoods) {
    const p = new Path2D();
    h.rings.forEach((r) => trace(p, r, true));
    outlines.set(h.name, p);
    outside.addPath(p);
  }
  return { chunks, hoods, outlines, outside, streets, relief };
}

/** Sets the canvas so that map units can be drawn: the camera's place is in the middle. */
export function toMap(g: CanvasRenderingContext2D, c: Camera, width: number, height: number, density: number) {
  const k = c.zoom * density;
  g.setTransform(k, 0, 0, k, (width / 2 - c.x * c.zoom) * density, (height / 2 - c.y * c.zoom) * density);
}

export function drawGround(g: CanvasRenderingContext2D, city: City, c: Camera, width: number, height: number, density: number) {
  const z = c.zoom;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = LAND;
  g.fillRect(0, 0, width * density, height * density);
  toMap(g, c, width, height, density);
  g.lineJoin = 'round';
  const pad = 20 / z;
  const view = { left: c.x - width / 2 / z - pad, right: c.x + width / 2 / z + pad, top: c.y - height / 2 / z - pad, bottom: c.y + height / 2 / z + pad };
  const each = (kind: string, draw: (p: Path2D) => void) => {
    for (const k of city.chunks.get(kind) ?? []) if (k.box.right >= view.left && k.box.left <= view.right && k.box.bottom >= view.top && k.box.top <= view.bottom) draw(k.path);
  };
  const stroke = (kind: string, color: string, px: number, dash: number[] = [], cap: CanvasLineCap = 'round') => {
    g.strokeStyle = color;
    g.lineWidth = px / z;
    g.lineCap = cap;
    g.setLineDash(dash.map((d) => d / z));
    each(kind, (p) => g.stroke(p));
    g.setLineDash([]);
  };
  const fill = (kind: string, color: string) => {
    g.fillStyle = color;
    each(kind, (p) => g.fill(p, 'evenodd'));
  };
  const wide = (metres: number, least: number) => Math.max((metres / METRES) * z, least);

  for (const [kind, color] of FILLS) fill(kind, color);
  if (city.relief) {
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = z < 0.5 ? 0.8 : 0.4;
    g.drawImage(city.relief, RELIEF.left, RELIEF.top, city.relief.naturalWidth * RELIEF.step, city.relief.naturalHeight * RELIEF.step);
    g.restore();
  }
  fill('w', '#a6d1ee');
  stroke('D', '#a6d1ee', wide(5, 1));
  if (z > 0.9) {
    fill('b', '#e2ddd3');
    if (z > 1.5) stroke('b', '#c9c2b4', 0.7);
  }
  if (z > 0.3) stroke('K', '#c9bfa8', 1.1, [4, 3], 'butt');
  const small = z > 0.12;
  const roads: [string, number, number][] = [];
  if (z > 0.6) roads.push(['V', wide(4, 1.2), 0.9]);
  if (small) roads.push(['N', wide(7, z > 0.4 ? 1.8 : 0.8), 0.9]);
  roads.push(['R', wide(10, small ? 2.6 : 1.4), 1], ['M', wide(13, small ? 3.6 : 2), 1.2]);
  for (const [kind, w, edge] of roads) stroke(kind, kind === 'M' ? '#ddae45' : '#d3cdc0', w + edge);
  for (const [kind, w] of roads) stroke(kind, kind === 'M' ? '#fcd97c' : '#ffffff', w);
  stroke('T', '#8c929a', 1.6);
  if (z > 0.5) stroke('T', '#8c929a', 4.5, [0.9, 6], 'butt');

  g.fillStyle = 'rgba(244,242,236,0.82)';
  g.fill(city.outside, 'evenodd');
  g.strokeStyle = 'rgba(107,124,147,0.65)';
  g.lineWidth = (z < 0.15 ? 0.8 : 1.3) / z;
  g.setLineDash(z < 0.1 ? [] : [7 / z, 4 / z]);
  for (const p of city.outlines.values()) g.stroke(p);
  g.setLineDash([]);
}

type Rect = [number, number, number, number];

/** Names that do not run into each other: neighbourhoods first, then the longest streets. */
export function drawNames(g: CanvasRenderingContext2D, city: City, c: Camera, width: number, height: number, density: number, note?: (hood: string) => string | null) {
  g.setTransform(density, 0, 0, density, 0, 0);
  const taken: Rect[] = [];
  const free = (r: Rect) => !taken.some((t) => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1]);
  const at = (p: Point) => ({ x: width / 2 + (p.x - c.x) * c.zoom, y: height / 2 + (p.y - c.y) * c.zoom });
  const write = (text: string, x: number, y: number, color: string) => {
    g.lineWidth = 3.5;
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(255,255,255,0.92)';
    g.strokeText(text, x, y);
    g.fillStyle = color;
    g.fillText(text, x, y);
  };
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const h of [...city.hoods].sort((a, b) => b.box.right - b.box.left - (a.box.right - a.box.left))) {
    const p = at(h.label);
    if (p.x < 0 || p.y < 0 || p.x > width || p.y > height || c.zoom > 2.5) continue;
    const extra = note?.(h.name) ?? null;
    g.font = '600 13px system-ui, sans-serif';
    const w = g.measureText(h.name).width / 2 + 4;
    const r: Rect = [p.x - w, p.y - 9, p.x + w, p.y + (extra ? 25 : 9)];
    if (!free(r)) continue;
    taken.push(r);
    write(h.name, p.x, p.y, '#1d2b3a');
    if (extra) {
      g.font = '700 14px system-ui, sans-serif';
      write(extra, p.x, p.y + 17, '#1d2b3a');
    }
  }
  if (c.zoom < 0.9) return;
  g.font = '500 11.5px system-ui, sans-serif';
  for (const s of [...city.streets].sort((a, b) => b.length - a.length)) {
    if (s.length * c.zoom < g.measureText(s.name).width + 10) continue;
    let left = s.length / 2;
    let i = 1;
    let d = 0;
    for (; i < s.line.length; i++) {
      d = Math.hypot(s.line[i].x - s.line[i - 1].x, s.line[i].y - s.line[i - 1].y);
      if (left <= d) break;
      left -= d;
    }
    const a = s.line[i - 1];
    const b = s.line[i];
    if (!a || !b || !d) continue;
    const p = at({ x: a.x + ((b.x - a.x) * left) / d, y: a.y + ((b.y - a.y) * left) / d });
    if (p.x < 0 || p.y < 0 || p.x > width || p.y > height) continue;
    let angle = Math.atan2(b.y - a.y, b.x - a.x);
    if (Math.abs(angle) > Math.PI / 2) angle += Math.PI;
    const w = g.measureText(s.name).width / 2 + 3;
    const rx = Math.abs(Math.cos(angle)) * w + 7;
    const ry = Math.abs(Math.sin(angle)) * w + 7;
    const r: Rect = [p.x - rx, p.y - ry, p.x + rx, p.y + ry];
    if (!free(r)) continue;
    taken.push(r);
    g.save();
    g.translate(p.x, p.y);
    g.rotate(angle);
    write(s.name, 0, 0, '#54606d');
    g.restore();
  }
}

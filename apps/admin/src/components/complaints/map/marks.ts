import type { Cluster, MapState, Placed, Point } from '@/lib/complaints/map';

/** State colours for the light map ground, told apart by shape as well (dataviz palette, checked for all pairs). */
export const STATE_COLOR: Record<MapState, string> = { overdue: '#d03b3b', open: '#257de0', done: '#008a6e' };
/** One hue, light to dark: few to many. */
export const RAMP = ['#cce3fd', '#84b9f3', '#338ced', '#1b64be', '#0e3d7e'];

/** Overdue is a triangle, open a circle, finished a square. */
export function shape(g: CanvasRenderingContext2D, state: MapState, x: number, y: number, r: number) {
  g.beginPath();
  if (state === 'open') g.arc(x, y, r, 0, Math.PI * 2);
  else if (state === 'done') g.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
  else {
    g.moveTo(x, y - r * 1.2);
    g.lineTo(x + r * 1.15, y + r * 0.85);
    g.lineTo(x - r * 1.15, y + r * 0.85);
    g.closePath();
  }
}

export const clusterRadius = (n: number) => (n === 1 ? 9 : Math.min(26, 13 + Math.sqrt(n) * 1.6));

export function drawClusters(g: CanvasRenderingContext2D, clusters: Cluster[], at: (p: Point) => Point, picked: ReadonlySet<string>) {
  g.lineJoin = 'round';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const k of [...clusters].sort((a, b) => a.items.length - b.items.length)) {
    const p = at(k);
    const r = clusterRadius(k.items.length);
    const chosen = k.items.some((c) => picked.has(c.id));
    if (k.items.length === 1) {
      shape(g, k.items[0].state, p.x, p.y, r);
      g.lineWidth = chosen ? 7 : 4;
      g.strokeStyle = chosen ? '#1d2b3a' : '#ffffff';
      g.stroke();
      g.fillStyle = STATE_COLOR[k.items[0].state];
      g.fill();
      continue;
    }
    // A ring in the shares of the states around the number.
    g.beginPath();
    g.arc(p.x, p.y, r + 2, 0, Math.PI * 2);
    g.fillStyle = chosen ? '#1d2b3a' : '#ffffff';
    g.fill();
    let from = -Math.PI / 2;
    for (const s of ['overdue', 'open', 'done'] as const) {
      const n = k.items.filter((c) => c.state === s).length;
      if (!n) continue;
      const to = from + (n / k.items.length) * Math.PI * 2;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.arc(p.x, p.y, r, from, to);
      g.closePath();
      g.fillStyle = STATE_COLOR[s];
      g.fill();
      from = to;
    }
    g.beginPath();
    g.arc(p.x, p.y, r - 5, 0, Math.PI * 2);
    g.fillStyle = '#ffffff';
    g.fill();
    g.fillStyle = '#1d2b3a';
    g.font = `700 ${k.items.length > 99 ? 11 : 13}px system-ui, sans-serif`;
    g.fillText(String(k.items.length), p.x, p.y + 0.5);
  }
}

/** Complaints per area as a cloud; the densest place in view is the darkest. */
export function drawHeat(g: CanvasRenderingContext2D, items: Placed[], at: (p: Point) => Point, width: number, height: number) {
  const w = Math.ceil(width / 3);
  const h = Math.ceil(height / 3);
  const reach = 12;
  const sum = new Float32Array(w * h);
  for (const c of items) {
    if (!c.at) continue;
    const p = at(c.at);
    const cx = p.x / 3;
    const cy = p.y / 3;
    for (let y = Math.max(0, Math.floor(cy - reach)); y < Math.min(h, cy + reach); y++)
      for (let x = Math.max(0, Math.floor(cx - reach)); x < Math.min(w, cx + reach); x++) {
        const d = 1 - ((x - cx) ** 2 + (y - cy) ** 2) / (reach * reach);
        if (d > 0) sum[y * w + x] += d * d;
      }
  }
  let max = 0;
  for (const v of sum) if (v > max) max = v;
  if (!max) return;
  const small = document.createElement('canvas');
  small.width = w;
  small.height = h;
  const s = small.getContext('2d')!;
  const image = s.createImageData(w, h);
  const colors = RAMP.map((c) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16)));
  sum.forEach((v, i) => {
    const share = v / max;
    if (share < 0.02) return;
    const f = share * (colors.length - 1);
    const a = colors[Math.floor(f)];
    const b = colors[Math.min(colors.length - 1, Math.floor(f) + 1)];
    for (let k = 0; k < 3; k++) image.data[i * 4 + k] = a[k] + (b[k] - a[k]) * (f % 1);
    image.data[i * 4 + 3] = Math.min(1, share * 3) * 205;
  });
  s.putImageData(image, 0, 0);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(small, 0, 0, w * 3, h * 3);
}

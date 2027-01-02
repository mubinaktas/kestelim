'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  applyFilter, boxOf, cluster, countHoods, fit, hoodAt, MAP_STATES, NO_FILTER, parseBase, parseHood, parseStreet, place, steps, zoomAt,
  type Camera, type Cluster, type ComplaintMapData, type HoodCount, type MapFilter, type MapState, type Placed, type Point,
} from '@/lib/complaints/map';
import { PRIORITIES } from '@/lib/complaints/inbox';
import { tr } from '@/messages/tr';
import { buildCity, drawGround, drawNames, toMap, type City } from './ground';
import { clusterRadius, drawClusters, drawHeat, RAMP, shape, STATE_COLOR } from './marks';

const t = tr.complaints.map;
const selectClass = 'min-h-12 w-full rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';
const roundButton = 'inline-flex h-12 w-12 items-center justify-center bg-white text-2xl font-semibold text-[#1d2b3a] hover:bg-[#eef2f6]';
const MODES = ['points', 'heat', 'hoods'] as const;
type Mode = (typeof MODES)[number];
/** Kestel's centre, where most people live. */
const TOWN: Camera = { x: 1650, y: 7300, zoom: 0.33 };
/** The list shows this many; filters narrow it further. */
const LIST = 50;

async function loadCity(): Promise<City> {
  const get = async (f: string) => {
    const res = await fetch(`/city/${f}`);
    if (!res.ok) throw new Error(f);
    return res;
  };
  const relief = new Promise<HTMLImageElement | null>((done) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = '/city/relief.jpg';
  });
  const [base, names] = await Promise.all([get('base.txt').then((r) => r.text()), get('names.json').then((r) => r.json() as Promise<{ hoods: string[]; streets: string[] }>)]);
  return buildCity(parseBase(base), names.hoods.map(parseHood), names.streets.map(parseStreet), await relief);
}

function StateMark({ state }: { state: MapState }) {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" aria-hidden="true">
      {state === 'open' ? <circle cx="10" cy="10" r="8" fill={STATE_COLOR.open} /> : state === 'done' ? <rect x="3" y="3" width="14" height="14" fill={STATE_COLOR.done} /> : <path d="M10 1 L19 18 L1 18 Z" fill={STATE_COLOR.overdue} />}
    </svg>
  );
}

function Row({ c }: { c: Placed }) {
  return (
    <li className="flex flex-col gap-1 border-b border-outline-variant py-3 last:border-0">
      <Link href={`/complaints/${c.id}`} className="font-semibold text-primary underline">
        {c.title}
      </Link>
      <span className="text-sm text-on-surface-variant">{[c.trackingNo, c.categoryName, c.hood].filter(Boolean).join(' · ')}</span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-on-surface">
        <span className="inline-flex items-center gap-1.5">
          <StateMark state={c.state} />
          {c.state === 'overdue' ? `${tr.complaints.status[c.status]}, ${t.states.overdue.toLocaleLowerCase('tr')}` : tr.complaints.status[c.status]}
        </span>
        {c.priority === 'URGENT' || c.priority === 'HIGH' ? <StatusBadge tone={c.priority === 'URGENT' ? 'error' : 'warning'}>{tr.complaints.priority[c.priority]}</StatusBadge> : null}
        {c.supportCount ? <span>{t.support.replace('{n}', String(c.supportCount))}</span> : null}
        {c.at ? null : <span>{t.noPlace}</span>}
      </span>
    </li>
  );
}

function Pick({ id, label, value, all, options, onChange }: { id: string; label: string; value: string; all: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold text-on-surface">
        {label}
      </label>
      <select id={id} className={selectClass} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{all}</option>
        {options.map(([v, name]) => (
          <option key={v} value={v}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Distinct [id, name] pairs that occur, by name. */
function choices(items: Placed[], id: (c: Placed) => string | null, name: (c: Placed) => string | null): [string, string][] {
  const found = new Map<string, string>();
  for (const c of items) if (id(c)) found.set(id(c)!, name(c) ?? tr.complaints.reports.unknown);
  return [...found].sort((a, b) => a[1].localeCompare(b[1], 'tr'));
}

/** Where complaints are, on the app's own city map (K-255): marks, density or neighbourhoods, with filters, counts and a list. */
export function ComplaintMap({ data }: { data: ComplaintMapData }) {
  const [city, setCity] = useState<City | null>(null);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<Mode>('points');
  const [filter, setFilter] = useState<MapFilter>(NO_FILTER);
  const [picked, setPicked] = useState<string[]>([]);
  const [hover, setHover] = useState<{ x: number; y: number; title: string; text: string } | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const camera = useRef<Camera>(TOWN);
  const ground = useRef<{ canvas: HTMLCanvasElement; camera: Camera; width: number; height: number } | null>(null);
  const clusters = useRef<Cluster[]>([]);
  const request = useRef(0);

  const load = useCallback(() => {
    setFailed(false);
    loadCity().then(setCity, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const items = useMemo(() => place(data.items, city?.hoods ?? []), [data, city]);
  const shown = useMemo(() => applyFilter(items, filter), [items, filter]);
  // The ranking compares neighbourhoods, so it leaves the neighbourhood filter out.
  const ranking = useMemo(() => countHoods(applyFilter(items, { ...filter, hood: '' })), [items, filter]);
  const chosen = useMemo(() => new Set(picked), [picked]);
  const list = picked.length ? shown.filter((c) => chosen.has(c.id)) : shown;
  const legend = useMemo(() => steps(Math.max(0, ...ranking.filter((r) => r.name !== null).map((r) => r.total))), [ranking]);
  const change = (patch: Partial<MapFilter>) => {
    setFilter((f) => ({ ...f, ...patch }));
    setPicked([]);
  };

  const draw = useCallback(() => {
    const el = canvas.current;
    const { width, height } = size;
    if (!el || !city || !width) return;
    const density = Math.min(2, window.devicePixelRatio || 1);
    if (el.width !== Math.round(width * density) || el.height !== Math.round(height * density)) {
      el.width = Math.round(width * density);
      el.height = Math.round(height * density);
    }
    const g = el.getContext('2d')!;
    const c = camera.current;

    // The ground is drawn a good deal larger than the screen and only moved until the view leaves it.
    const gw = Math.round(width * 1.6);
    const gh = Math.round(height * 1.6);
    let k = ground.current;
    const reachX = k ? (k.width / k.camera.zoom - width / c.zoom) / 2 : 0;
    const reachY = k ? (k.height / k.camera.zoom - height / c.zoom) / 2 : 0;
    const stretch = k ? c.zoom / k.camera.zoom : 0;
    if (!k || k.width !== gw || k.height !== gh || stretch > 1.25 || stretch < 0.8 || Math.abs(c.x - k.camera.x) > reachX || Math.abs(c.y - k.camera.y) > reachY) {
      const picture = k?.canvas ?? document.createElement('canvas');
      picture.width = Math.round(gw * density);
      picture.height = Math.round(gh * density);
      drawGround(picture.getContext('2d')!, city, c, gw, gh, density);
      k = ground.current = { canvas: picture, camera: { ...c }, width: gw, height: gh };
    }
    g.setTransform(density, 0, 0, density, 0, 0);
    g.clearRect(0, 0, width, height);
    const s = c.zoom / k.camera.zoom;
    g.drawImage(k.canvas, width / 2 + (k.camera.x - c.x) * c.zoom - (gw / 2) * s, height / 2 + (k.camera.y - c.y) * c.zoom - (gh / 2) * s, gw * s, gh * s);

    const at = (p: Point) => ({ x: width / 2 + (p.x - c.x) * c.zoom, y: height / 2 + (p.y - c.y) * c.zoom });
    const counts = new Map(ranking.map((r) => [r.name, r.total]));
    toMap(g, c, width, height, density);
    if (mode === 'hoods') {
      for (const [name, path] of city.outlines) {
        const n = counts.get(name) ?? 0;
        const step = legend.findIndex((top) => n <= top);
        if (!n || step < 0) continue;
        g.globalAlpha = 0.72;
        g.fillStyle = RAMP[legend.length === 1 ? 2 : Math.round((step * (RAMP.length - 1)) / (legend.length - 1))];
        g.fill(path, 'evenodd');
        g.globalAlpha = 1;
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2 / c.zoom;
        g.stroke(path);
      }
    }
    const outline = filter.hood ? city.outlines.get(filter.hood) : undefined;
    if (outline) {
      g.strokeStyle = '#1d2b3a';
      g.lineWidth = 3 / c.zoom;
      g.stroke(outline);
    }
    g.setTransform(density, 0, 0, density, 0, 0);
    if (mode === 'heat') drawHeat(g, shown, at, width, height);
    drawNames(g, city, c, width, height, density, mode === 'hoods' ? (name) => (counts.get(name) ? String(counts.get(name)) : null) : undefined);
    g.setTransform(density, 0, 0, density, 0, 0);
    clusters.current = mode === 'points' ? cluster(shown, c.zoom) : [];
    drawClusters(g, clusters.current, at, chosen);
    // The scale: the longest round length that fits a sixth of the width.
    const metres = [10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10].find((m) => (m / 2) * c.zoom <= width / 6) ?? 10;
    const bar = (metres / 2) * c.zoom;
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.fillRect(8, height - 30, bar + 12, 24);
    g.strokeStyle = g.fillStyle = '#1d2b3a';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(14, height - 16);
    g.lineTo(14, height - 11);
    g.lineTo(14 + bar, height - 11);
    g.lineTo(14 + bar, height - 16);
    g.stroke();
    g.font = '500 11px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillText(metres >= 1000 ? `${metres / 1000} km` : `${metres} m`, 14, height - 21);
  }, [city, size, mode, shown, ranking, legend, chosen, filter.hood]);

  const redraw = useRef(draw);
  redraw.current = draw;
  const schedule = useCallback(() => {
    if (!request.current)
      request.current = requestAnimationFrame(() => {
        request.current = 0;
        redraw.current();
      });
  }, []);
  useEffect(schedule, [draw, schedule]);
  useEffect(() => () => cancelAnimationFrame(request.current), []);

  const move = useCallback(
    (next: Camera) => {
      camera.current = { zoom: next.zoom, x: Math.min(14_000, Math.max(-1000, next.x)), y: Math.min(17_500, Math.max(-1000, next.y)) };
      setHover(null);
      schedule();
    },
    [schedule],
  );

  useEffect(() => {
    const el = frame.current!;
    const watch = new ResizeObserver(() => setSize({ width: el.clientWidth, height: el.clientHeight }));
    watch.observe(el);
    // React's own wheel listener cannot keep the page from scrolling.
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const d = Math.max(-120, Math.min(120, e.deltaMode ? e.deltaY * 32 : e.deltaY));
      move(zoomAt(camera.current, Math.exp(-d * (e.ctrlKey ? 0.01 : 0.0022)), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2));
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      watch.disconnect();
      el.removeEventListener('wheel', wheel);
    };
  }, [move]);

  const pointers = useRef(new Map<number, Point>());
  const travelled = useRef(0);
  const local = (e: { clientX: number; clientY: number }) => {
    const r = frame.current!.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  };
  const hit = (p: Point): Cluster | undefined => {
    const c = camera.current;
    return clusters.current
      .map((k) => ({ k, d: Math.hypot((k.x - c.x) * c.zoom - p.x, (k.y - c.y) * c.zoom - p.y) }))
      .filter(({ k, d }) => d <= clusterRadius(k.items.length) + 6)
      .sort((a, b) => a.d - b.d)[0]?.k;
  };
  const hoodUnder = (p: Point) => (city ? hoodAt(city.hoods, { x: camera.current.x + p.x / camera.current.zoom, y: camera.current.y + p.y / camera.current.zoom }) : undefined);

  const onMove = (e: React.PointerEvent) => {
    const now = local(e);
    const before = pointers.current.get(e.pointerId);
    if (!before) {
      const k = hit(now);
      const h = !k && mode === 'hoods' ? hoodUnder(now) : undefined;
      const n = h && ranking.find((r) => r.name === h.name);
      const at = { x: now.x + size.width / 2, y: now.y + size.height / 2 };
      if (k) setHover({ ...at, title: k.items.length === 1 ? k.items[0].title : t.many.replace('{n}', String(k.items.length)), text: k.items.length === 1 ? [k.items[0].categoryName, t.states[k.items[0].state]].filter(Boolean).join(' · ') : MAP_STATES.map((s) => [s, k.items.filter((c) => c.state === s).length] as const).filter(([, c]) => c).map(([s, c]) => `${t.states[s]}: ${c}`).join(' · ') });
      else if (h) setHover({ ...at, title: h.name, text: summary(n) });
      else setHover(null);
      return;
    }
    const others = [...pointers.current].filter(([id]) => id !== e.pointerId).map(([, p]) => p);
    travelled.current += Math.hypot(now.x - before.x, now.y - before.y);
    pointers.current.set(e.pointerId, now);
    const c = camera.current;
    if (others.length) {
      const o = others[0];
      const factor = Math.hypot(now.x - o.x, now.y - o.y) / Math.max(1, Math.hypot(before.x - o.x, before.y - o.y));
      const panned = { ...c, x: c.x - (now.x - before.x) / 2 / c.zoom, y: c.y - (now.y - before.y) / 2 / c.zoom };
      move(zoomAt(panned, factor, (now.x + o.x) / 2, (now.y + o.y) / 2));
    } else if (travelled.current > 4) move({ ...c, x: c.x - (now.x - before.x) / c.zoom, y: c.y - (now.y - before.y) / c.zoom });
  };
  const onUp = (e: React.PointerEvent) => {
    const tapped = pointers.current.size === 1 && travelled.current <= 4 && e.type === 'pointerup';
    pointers.current.delete(e.pointerId);
    if (!tapped) return;
    const p = local(e);
    const k = hit(p);
    if (k) {
      setPicked(k.items.map((c) => c.id));
      const box = boxOf(k.items.map((c) => c.at!));
      // A group that would come apart is shown closer.
      if (k.items.length > 1 && Math.max(box.right - box.left, box.bottom - box.top) > 3) move(fit(box, size.width, size.height, camera.current.zoom * 4));
    } else if (mode === 'hoods') goHood(hoodUnder(p)?.name ?? '');
    else setPicked([]);
  };
  const goHood = (name: string) => {
    change({ hood: name });
    const h = city?.hoods.find((x) => x.name === name);
    if (h) move(fit(h.box, size.width, size.height));
  };
  const whole = () => city && move(fit(boxOf(city.hoods.flatMap((h) => h.rings.flat())), size.width, size.height));
  const onKey = (e: React.KeyboardEvent) => {
    const c = camera.current;
    const step = 80 / c.zoom;
    const go: Record<string, () => void> = {
      ArrowLeft: () => move({ ...c, x: c.x - step }), ArrowRight: () => move({ ...c, x: c.x + step }), ArrowUp: () => move({ ...c, y: c.y - step }), ArrowDown: () => move({ ...c, y: c.y + step }),
      '+': () => move(zoomAt(c, 1.5)), '=': () => move(zoomAt(c, 1.5)), '-': () => move(zoomAt(c, 1 / 1.5)), '0': () => whole(),
    };
    if (!go[e.key] || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    go[e.key]();
  };

  const count = (s: MapState) => shown.filter((c) => c.state === s).length;
  const located = shown.filter((c) => c.at).length;
  const tiles: [string, number, MapState | null][] = [[t.total, shown.length, null], [t.states.overdue, count('overdue'), 'overdue'], [t.states.open, count('open'), 'open'], [t.states.done, count('done'), 'done']];
  const filtered = JSON.stringify(filter) !== JSON.stringify(NO_FILTER);
  const most = Math.max(1, ...ranking.map((r) => r.total));

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Pick id="m-state" label={t.state} value={filter.state} all={t.all} options={MAP_STATES.map((s) => [s, t.states[s]])} onChange={(v) => change({ state: v as MapFilter['state'] })} />
        <Pick id="m-category" label={t.category} value={filter.categoryId} all={t.all} options={choices(items, (c) => c.categoryId, (c) => c.categoryName)} onChange={(v) => change({ categoryId: v })} />
        <Pick id="m-priority" label={t.priority} value={filter.priority} all={t.all} options={PRIORITIES.map((p) => [p, tr.complaints.priority[p]])} onChange={(v) => change({ priority: v })} />
        <Pick id="m-unit" label={t.unit} value={filter.unitId} all={t.all} options={choices(items, (c) => c.unitId, (c) => c.unitName)} onChange={(v) => change({ unitId: v })} />
        <Pick id="m-hood" label={t.hood} value={filter.hood} all={t.all} options={choices(items, (c) => c.hood, (c) => c.hood)} onChange={goHood} />
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-live="polite">
        {tiles.map(([name, n, s]) => (
          <div key={name} className="flex flex-col gap-1 rounded-lg bg-surface-lowest p-4 shadow-sm">
            <dt className="flex items-center gap-2 text-sm text-on-surface-variant">
              {s ? <StateMark state={s} /> : null}
              {name}
            </dt>
            <dd className="text-2xl font-semibold tabular-nums text-on-surface">{n}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="m-map" className="flex min-w-0 flex-col gap-3">
          <h2 id="m-map" className="sr-only">
            {t.mapTitle}
          </h2>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label={t.mode} className="flex flex-wrap gap-2">
              {MODES.map((m) => (
                <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setHover(null); }} className={`inline-flex min-h-12 items-center rounded-sm px-4 font-semibold ${mode === m ? 'bg-primary text-on-primary' : 'border border-outline bg-surface-lowest text-primary'}`}>
                  {t.modes[m]}
                </button>
              ))}
            </div>
            {filtered ? (
              <button type="button" className="min-h-12 px-2 font-semibold text-primary underline" onClick={() => change(NO_FILTER)}>
                {t.clear}
              </button>
            ) : null}
          </div>
          <div ref={frame} className="relative h-[70vh] min-h-96 touch-none overflow-hidden rounded-lg bg-[#f4f2ec] shadow-sm">
            <canvas
              ref={canvas}
              tabIndex={0}
              role="application"
              aria-label={t.mapLabel}
              aria-describedby="m-keys"
              data-ready={city ? 'true' : undefined}
              className="absolute inset-0 h-full w-full cursor-grab focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-primary active:cursor-grabbing"
              onKeyDown={onKey}
              onPointerDown={(e) => {
                if (e.button) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                if (!pointers.current.size) travelled.current = 0;
                pointers.current.set(e.pointerId, local(e));
              }}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onPointerLeave={() => setHover(null)}
              onDoubleClick={(e) => { const p = local(e); move(zoomAt(camera.current, 2, p.x, p.y)); }}
            />
            {!city ? (
              <div role={failed ? 'alert' : 'status'} className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[#1d2b3a]">
                {failed ? t.failed : t.loading}
                {failed ? (
                  <button type="button" onClick={load} className="min-h-12 rounded-sm border border-[#1d2b3a] bg-white px-5 font-semibold">
                    {t.retry}
                  </button>
                ) : null}
              </div>
            ) : null}
            <div className="absolute bottom-10 right-3 flex flex-col gap-2">
              <button type="button" className={`${roundButton} rounded-lg text-sm shadow-md`} onClick={whole} aria-label={t.whole} title={t.whole}>
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
                </svg>
              </button>
              <div className="flex flex-col divide-y divide-[#d5dbe1] overflow-hidden rounded-lg shadow-md">
                <button type="button" className={roundButton} onClick={() => move(zoomAt(camera.current, 1.6))} aria-label={t.closer}>
                  +
                </button>
                <button type="button" className={roundButton} onClick={() => move(zoomAt(camera.current, 1 / 1.6))} aria-label={t.farther}>
                  −
                </button>
              </div>
            </div>
            <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-white/95 px-3 py-2 text-sm text-[#1d2b3a] shadow-md">
              {mode === 'points' ? (
                <ul className="flex flex-col gap-1">
                  {MAP_STATES.map((s) => (
                    <li key={s} className="flex items-center gap-2">
                      <StateMark state={s} />
                      {t.states[s]}
                    </li>
                  ))}
                </ul>
              ) : mode === 'heat' ? (
                <div className="flex items-center gap-2">
                  {t.few}
                  <span className="h-3 w-28 rounded-sm" style={{ background: `linear-gradient(90deg, ${RAMP.join(',')})` }} />
                  {t.lots}
                </div>
              ) : (
                <ul className="flex flex-col gap-1">
                  {legend.map((top, i) => (
                    <li key={top} className="flex items-center gap-2">
                      <span className="h-4 w-4 rounded-sm" style={{ background: RAMP[legend.length === 1 ? 2 : Math.round((i * (RAMP.length - 1)) / (legend.length - 1))] }} />
                      {(legend[i - 1] ?? 0) + 1 === top ? top : `${(legend[i - 1] ?? 0) + 1}–${top}`}
                    </li>
                  ))}
                  {legend.length ? null : <li>{tr.complaints.empty}</li>}
                </ul>
              )}
            </div>
            {hover ? (
              <div className="pointer-events-none absolute z-10 max-w-64 rounded-md bg-[#1d2b3a] px-3 py-2 text-sm text-white shadow-lg" style={{ left: Math.max(4, Math.min(hover.x + 14, size.width - 260)), top: hover.y > size.height - 90 ? hover.y - 76 : hover.y + 14 }}>
                <strong className="block">{hover.title}</strong>
                {hover.text}
              </div>
            ) : null}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="absolute bottom-1 right-2 bg-white/80 px-1 text-xs text-[#1d2b3a] underline">
              © OpenStreetMap, TomTom, Microsoft, ESA
            </a>
          </div>
          <p id="m-keys" className="text-sm text-on-surface-variant">
            {t.keys}
          </p>
          {located < shown.length ? <p className="text-sm text-on-surface">{t.unplaced.replace('{n}', String(shown.length - located)).replace('{all}', String(shown.length))}</p> : null}
        </section>

        <section aria-labelledby="m-list" className="flex min-w-0 flex-col gap-2 rounded-lg bg-surface-lowest p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="m-list" className="text-xl font-semibold text-on-surface">
              {picked.length ? t.pickedTitle.replace('{n}', String(list.length)) : t.listTitle.replace('{n}', String(list.length))}
            </h2>
            {picked.length ? (
              <button type="button" className="min-h-12 px-2 font-semibold text-primary underline" onClick={() => setPicked([])}>
                {t.showAll}
              </button>
            ) : null}
          </div>
          {list.length ? (
            <ul className="overflow-y-auto pr-1 xl:max-h-[64vh]" tabIndex={0} aria-labelledby="m-list">
              {list.slice(0, LIST).map((c) => (
                <Row key={c.id} c={c} />
              ))}
              {list.length > LIST ? <li className="py-3 text-sm text-on-surface-variant">{t.more.replace('{n}', String(list.length - LIST))}</li> : null}
            </ul>
          ) : (
            <p className="text-on-surface-variant">{tr.complaints.empty}</p>
          )}
        </section>
      </div>

      <section aria-labelledby="m-rank" className="flex flex-col gap-3 rounded-lg bg-surface-lowest p-5 shadow-sm">
        <h2 id="m-rank" className="text-xl font-semibold text-on-surface">
          {t.rankTitle}
        </h2>
        {ranking.length ? (
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-labelledby="m-rank">
            <table className="w-full min-w-lg text-left text-base">
              <thead>
                <tr className="border-b border-outline-variant">
                  <th scope="col" className="py-2 font-semibold">{t.hood}</th>
                  <th scope="col" className="w-2/5 py-2 font-semibold">{t.total}</th>
                  <th scope="col" className="py-2 text-right font-semibold">{t.openAll}</th>
                  <th scope="col" className="py-2 text-right font-semibold">{t.states.overdue}</th>
                </tr>
              </thead>
              <tbody>
                {ranking.map((r) => (
                  <tr key={r.name ?? ''} className="border-b border-outline-variant last:border-0">
                    <th scope="row" className="py-1 font-normal">
                      {r.name ? (
                        <button type="button" aria-pressed={filter.hood === r.name} onClick={() => goHood(filter.hood === r.name ? '' : r.name!)} className={`min-h-12 text-left text-primary underline ${filter.hood === r.name ? 'font-semibold' : ''}`}>
                          {r.name}
                        </button>
                      ) : (
                        t.nowhere
                      )}
                    </th>
                    <td className="py-1">
                      <span className="flex items-center gap-2 tabular-nums">
                        <span className="h-3 rounded-r-sm bg-chart-1" style={{ width: `${(r.total / most) * 75}%` }} aria-hidden="true" />
                        {r.total}
                      </span>
                    </td>
                    <td className="py-1 text-right tabular-nums">{r.open}</td>
                    <td className="py-1 text-right tabular-nums">{r.overdue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-on-surface-variant">{tr.complaints.empty}</p>
        )}
      </section>
    </div>
  );
}

function summary(n: HoodCount | undefined): string {
  return n ? `${t.total}: ${n.total} · ${t.openAll}: ${n.open} · ${t.states.overdue}: ${n.overdue}` : tr.complaints.empty;
}

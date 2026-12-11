'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import {
  overlappingRows,
  slotsPerDay,
  sortRows,
  templateProblems,
  toDto,
  toRow,
  unusedMinutes,
  WEEKDAYS,
  type TemplateDto,
  type TemplateRow,
} from '@/lib/appointments/manage';
import { bff } from '@/lib/bff-client';
import { tr } from '@/messages/tr';

const t = tr.appointments.manage.templates;
const cell = 'min-h-12 w-full rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';
const lbl = 'text-sm font-semibold text-on-surface';

/**
 * Weekly plan of a service (K-031, K-075). Rows are edited locally and saved together (`PUT …/templates` replaces
 * the set). Already opened slots and bookings stay; new slots open with "Saatleri aç" or the nightly job.
 * Rows are cards, not a table, so the editor stays usable at phone width and with large text (§9).
 */
export function TemplateEditor({ serviceId, templates, today }: { serviceId: string; templates: TemplateDto[]; today: string }) {
  const router = useRouter();
  const [rows, setRows] = useState<TemplateRow[]>(() => sortRows(templates.map(toRow)));
  const [error, setError] = useState<ApiError | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const update = (i: number, patch: Partial<TemplateRow>) => {
    setSaved(false);
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  };
  const blank = (): TemplateRow => ({ weekday: 0, start: '', end: '', slotMinutes: 15, capacity: 1, activeFrom: today, activeTo: '' });
  const overlaps = overlappingRows(rows);

  return (
    <div className="flex flex-col gap-4">
      {rows.length === 0 ? <p className="rounded-md bg-surface-low px-4 py-6 text-center text-on-surface-variant">{t.empty}</p> : null}
      <ol className="flex flex-col gap-3" aria-label={t.title}>
        {rows.map((r, i) => {
          const id = `tpl-${i}`;
          const n = slotsPerDay(r);
          const rest = unusedMinutes(r);
          return (
            <li key={i} className="rounded-md border border-outline-variant bg-surface-lowest p-4">
              <fieldset className="flex flex-col gap-3">
                <legend className="text-base font-semibold text-on-surface">
                  {i + 1}. {t.weekdays[r.weekday] ?? ''}
                </legend>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                  <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
                    <label htmlFor={`${id}-wd`} className={lbl}>
                      {t.weekday}
                    </label>
                    <select id={`${id}-wd`} value={r.weekday} onChange={(e) => update(i, { weekday: Number(e.target.value) })} className={cell}>
                      {WEEKDAYS.map((w) => (
                        <option key={w} value={w}>
                          {t.weekdays[w]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`${id}-start`} className={lbl}>
                      {t.start}
                    </label>
                    <input id={`${id}-start`} type="time" value={r.start} onChange={(e) => update(i, { start: e.target.value })} className={cell} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`${id}-end`} className={lbl}>
                      {t.end}
                    </label>
                    <input id={`${id}-end`} type="time" value={r.end} onChange={(e) => update(i, { end: e.target.value })} className={cell} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`${id}-slot`} className={lbl}>
                      {t.slot}
                    </label>
                    <input id={`${id}-slot`} type="number" inputMode="numeric" min={5} max={480} value={Number.isNaN(r.slotMinutes) ? '' : r.slotMinutes} onChange={(e) => update(i, { slotMinutes: e.target.valueAsNumber })} className={cell} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`${id}-cap`} className={lbl}>
                      {t.capacity}
                    </label>
                    <input id={`${id}-cap`} type="number" inputMode="numeric" min={1} max={500} value={Number.isNaN(r.capacity) ? '' : r.capacity} onChange={(e) => update(i, { capacity: e.target.valueAsNumber })} className={cell} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`${id}-from`} className={lbl}>
                      {t.from}
                    </label>
                    <input id={`${id}-from`} type="date" value={r.activeFrom} onChange={(e) => update(i, { activeFrom: e.target.value })} className={cell} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`${id}-to`} className={lbl}>
                      {t.to}
                    </label>
                    <input id={`${id}-to`} type="date" value={r.activeTo} aria-describedby={`${id}-to-hint`} onChange={(e) => update(i, { activeTo: e.target.value })} className={cell} />
                    <span id={`${id}-to-hint`} className="text-sm text-on-surface-variant">
                      {t.toHint}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-on-surface-variant">
                    {n ? t.perDay.replace('{n}', String(n)) : ''}
                    {n && rest ? ` · ${t.unused.replace('{n}', String(rest))}` : ''}
                  </p>
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => setRows((rs) => [...rs.slice(0, i + 1), { ...r }, ...rs.slice(i + 1)])} aria-label={`${t.copy}: ${i + 1}`}>
                      {t.copy}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSaved(false);
                        setRows((rs) => rs.filter((_, j) => j !== i));
                      }}
                      aria-label={`${t.remove}: ${i + 1}`}
                    >
                      {t.remove}
                    </Button>
                  </div>
                </div>
              </fieldset>
            </li>
          );
        })}
      </ol>

      {overlaps.map(([a, b]) => (
        <Banner key={`${a}-${b}`} tone="warning">
          {t.overlap.replace('{a}', String(a + 1)).replace('{b}', String(b + 1))}
        </Banner>
      ))}
      {problems.length ? (
        <Banner tone="error" role="alert">
          <ul className="list-disc pl-5">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Banner>
      ) : null}
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      {saved ? <Banner tone="success">{t.saved}</Banner> : null}

      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => setRows((rs) => [...rs, blank()])}>
          {t.add}
        </Button>
        <Button
          disabled={busy}
          aria-busy={busy}
          onClick={async () => {
            setError(null);
            setSaved(false);
            const found = rows
              .map((r, i) => ({ i, p: templateProblems(r) }))
              .filter((x) => x.p.length)
              .map((x) => t.invalidRows.replace('{n}', String(x.i + 1)).replace('{problems}', x.p.map((p) => t.problems[p]).join(', ')));
            setProblems(found);
            if (found.length) return;
            setBusy(true);
            const sorted = sortRows(rows);
            const res = await bff<TemplateDto[]>(`/bff/api/admin/services/${encodeURIComponent(serviceId)}/templates`, {
              method: 'PUT',
              body: { templates: sorted.map(toDto) },
            });
            setBusy(false);
            if (!res.ok) return setError(res.error);
            setRows(Array.isArray(res.data) ? sortRows(res.data.map(toRow)) : sorted);
            setSaved(true);
            router.refresh();
          }}
        >
          {busy ? t.saving : t.save}
        </Button>
      </div>
    </div>
  );
}

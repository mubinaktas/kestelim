'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { bulkNames } from '@/lib/library/desk';
import { tr } from '@/messages/tr';

const t = tr.library.resources;
const selectClass = 'min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';
const lbl = 'text-sm font-semibold text-on-surface';
export const FEATURES = ['POWER', 'WINDOW', 'QUIET', 'COMPUTER', 'ACCESSIBLE'] as const;

export type Resource = {
  id: string;
  type: 'DESK' | 'ROOM' | 'EVENT';
  name: string;
  zone: string | null;
  floor: number | null;
  capacity: number;
  features: string[];
  active: boolean;
};

/** Shared fields (zone, floor, capacity, features) → API body; null = a number out of the API range. */
function common(d: FormData): Record<string, unknown> | null {
  const zone = String(d.get('zone') ?? '').trim();
  const floorRaw = String(d.get('floor') ?? '').trim();
  const capRaw = String(d.get('capacity') ?? '').trim();
  const floor = floorRaw ? Number(floorRaw) : undefined;
  const capacity = capRaw ? Number(capRaw) : 1;
  if ((floor !== undefined && (!Number.isInteger(floor) || floor < -5 || floor > 50)) || !Number.isInteger(capacity) || capacity < 1 || capacity > 500) return null;
  return { zone: zone || undefined, ...(floor !== undefined ? { floor } : {}), capacity, features: d.getAll('features').map(String) };
}

function Fields({ idp, r }: { idp: string; r?: Resource }) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${idp}-type`} className={lbl}>
            {t.kind}
          </label>
          <select id={`${idp}-type`} name="type" defaultValue={r?.type ?? 'DESK'} className={selectClass}>
            {(['DESK', 'ROOM', 'EVENT'] as const).map((k) => (
              <option key={k} value={k}>
                {t.type[k]}
              </option>
            ))}
          </select>
        </div>
        <TextField id={`${idp}-zone`} name="zone" label={t.zone} defaultValue={r?.zone ?? ''} maxLength={80} />
        <div className="grid grid-cols-2 gap-3">
          <TextField id={`${idp}-floor`} name="floor" type="number" inputMode="numeric" label={t.floor} defaultValue={r?.floor ?? ''} />
          <TextField id={`${idp}-cap`} name="capacity" type="number" inputMode="numeric" label={t.cap} defaultValue={r?.capacity ?? 1} />
        </div>
      </div>
      <fieldset className="flex flex-wrap gap-x-5">
        <legend className={lbl}>{t.featureLabel}</legend>
        {FEATURES.map((f) => (
          <label key={f} className="flex min-h-12 items-center gap-2 text-base">
            <input type="checkbox" name="features" value={f} defaultChecked={r?.features.includes(f)} className="size-5 accent-primary" />
            {t.features[f]}
          </label>
        ))}
      </fieldset>
    </>
  );
}

function useSubmit() {
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const send = async (path: string, method: string, body: unknown, okText: string | null): Promise<boolean> => {
    setError(null);
    setDone(null);
    setBusy(true);
    const res = await bff<{ created?: number }>(path, { method, body });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return false;
    }
    if (okText) setDone(okText.replace('{n}', String(res.data?.created ?? 1)));
    router.refresh();
    return true;
  };
  const feedback = (
    <div aria-live="polite" className="flex flex-col gap-2">
      {problem ? <Banner tone="error">{problem}</Banner> : null}
      {error ? <Banner tone="error">{errorMessage(error)}</Banner> : null}
      {done ? <Banner tone="success">{done}</Banner> : null}
    </div>
  );
  return { send, feedback, setProblem, busy };
}

function Row({ r }: { r: Resource }) {
  const [editing, setEditing] = useState(false);
  const s = useSubmit();
  const idp = `res-${r.id}`;
  return (
    <li className="flex flex-col gap-3 rounded-lg bg-surface-lowest p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-1">
          <span className="text-lg font-semibold text-on-surface">{r.name}</span>
          <span className="text-sm text-on-surface-variant">
            {[t.type[r.type], r.zone ?? t.noZone, r.capacity > 1 ? t.capacity.replace('{n}', String(r.capacity)) : null, ...r.features.map((f) => t.features[f] ?? f)].filter(Boolean).join(' · ')}
          </span>
        </div>
        {!r.active ? <StatusBadge tone="neutral">{t.inactive}</StatusBadge> : null}
      </div>
      {editing ? (
        <form
          noValidate
          className="flex flex-col gap-3"
          aria-label={`${t.edit}: ${r.name}`}
          onSubmit={async (e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            const name = String(d.get('name') ?? '').trim();
            const c = common(d);
            if (!name || name.length > 80) return s.setProblem(t.nameRequired);
            if (!c) return s.setProblem(t.numberInvalid);
            s.setProblem(null);
            if (await s.send(`/bff/api/admin/library/resources/${encodeURIComponent(r.id)}`, 'PATCH', { name, type: d.get('type'), ...c, zone: c.zone ?? null }, null)) setEditing(false);
          }}
        >
          <TextField id={`${idp}-name`} name="name" label={t.name} defaultValue={r.name} maxLength={80} />
          <Fields idp={idp} r={r} />
          <div className="flex gap-3">
            <Button type="submit" disabled={s.busy}>
              {t.save}
            </Button>
            <Button variant="secondary" onClick={() => setEditing(false)}>
              {tr.staff.actions.cancel}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-start gap-3">
          <Button variant="secondary" onClick={() => setEditing(true)} aria-label={`${t.edit}: ${r.name}`}>
            {t.edit}
          </Button>
          {r.active ? (
            <ConfirmAction label={t.deactivate} question={t.deactivateConfirm} busy={s.busy} onConfirm={() => s.send(`/bff/api/admin/library/resources/${encodeURIComponent(r.id)}`, 'PATCH', { active: false }, null).then(() => undefined)} />
          ) : (
            <Button variant="secondary" disabled={s.busy} onClick={() => s.send(`/bff/api/admin/library/resources/${encodeURIComponent(r.id)}`, 'PATCH', { active: true }, null)}>
              {t.activate}
            </Button>
          )}
        </div>
      )}
      {s.feedback}
    </li>
  );
}

/** Rooms and desks of a library (K-033, K-078). Desks can be added one by one or as a numbered series. */
export function ResourceManager({ unitId, resources }: { unitId: string; resources: Resource[] }) {
  const one = useSubmit();
  const many = useSubmit();
  const [formKey, setFormKey] = useState(0);
  const path = `/bff/api/admin/library/units/${encodeURIComponent(unitId)}/resources`;
  return (
    <div className="flex flex-col gap-6">
      {resources.length ? (
        <ul className="flex flex-col gap-3" aria-label={t.title}>
          {resources.map((r) => (
            <Row key={r.id} r={r} />
          ))}
        </ul>
      ) : (
        <p className="rounded-md bg-surface-low px-4 py-6 text-center text-on-surface-variant">{t.empty}</p>
      )}

      <section aria-labelledby="res-many" className="flex flex-col gap-3 rounded-lg bg-surface-lowest p-5 shadow-sm">
        <h2 id="res-many" className="text-xl font-semibold text-on-surface">
          {t.addMany}
        </h2>
        <form
          key={`m${formKey}`}
          noValidate
          className="flex flex-col gap-3"
          aria-label={t.addMany}
          onSubmit={async (e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            const names = bulkNames(String(d.get('prefix') ?? ''), Number(d.get('from')), Number(d.get('to')));
            const c = common(d);
            if (!names) return many.setProblem(t.rangeInvalid);
            if (!c) return many.setProblem(t.numberInvalid);
            many.setProblem(null);
            if (await many.send(path, 'POST', { resources: names.map((name) => ({ type: d.get('type'), name, ...c })) }, t.added)) setFormKey((k) => k + 1);
          }}
        >
          <p className="text-sm text-on-surface-variant">{t.manyHint}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <TextField id="res-prefix" name="prefix" label={t.prefix} defaultValue="Masa" maxLength={70} />
            <TextField id="res-from" name="from" type="number" inputMode="numeric" label={t.from} defaultValue={1} />
            <TextField id="res-to" name="to" type="number" inputMode="numeric" label={t.to} />
          </div>
          <Fields idp="res-m" />
          {many.feedback}
          <div>
            <Button type="submit" disabled={many.busy}>
              {t.add}
            </Button>
          </div>
        </form>
      </section>

      <section aria-labelledby="res-one" className="flex flex-col gap-3 rounded-lg bg-surface-lowest p-5 shadow-sm">
        <h2 id="res-one" className="text-xl font-semibold text-on-surface">
          {t.addOne}
        </h2>
        <form
          key={`o${formKey}`}
          noValidate
          className="flex flex-col gap-3"
          aria-label={t.addOne}
          onSubmit={async (e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            const name = String(d.get('name') ?? '').trim();
            const c = common(d);
            if (!name || name.length > 80) return one.setProblem(t.nameRequired);
            if (!c) return one.setProblem(t.numberInvalid);
            one.setProblem(null);
            if (await one.send(path, 'POST', { resources: [{ type: d.get('type'), name, ...c }] }, t.added)) setFormKey((k) => k + 1);
          }}
        >
          <TextField id="res-name" name="name" label={t.name} maxLength={80} />
          <Fields idp="res-o" />
          {one.feedback}
          <div>
            <Button type="submit" disabled={one.busy}>
              {t.add}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import type { AdminUnit } from '@/lib/server/appointments';
import { tr } from '@/messages/tr';

const t = tr.appointments.manage.unitForm;

/** Create or edit a unit (ADMIN, SUPER_ADMIN; K-075). Address/phone need a source note (§0.2: no made-up data). */
export function UnitForm({ unit }: { unit?: AdminUnit }) {
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const idp = unit ? `unit-${unit.id}` : 'unit-new';

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={unit ? t.editTitle : t.newTitle}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const text = (k: string) => String(d.get(k) ?? '').trim();
        const name = text('name');
        setError(null);
        setDone(null);
        if (name.length < 2 || name.length > 120) return setProblem(t.nameRequired);
        setProblem(null);
        setBusy(true);
        const body: Record<string, unknown> = {
          name,
          description: text('description') || undefined,
          address: text('address') || undefined,
          phone: text('phone') || undefined,
          source: text('source') || undefined,
        };
        if (unit) body.active = d.get('active') === 'on';
        const res = unit
          ? await bff(`/bff/api/admin/units/${encodeURIComponent(unit.id)}`, { method: 'PATCH', body })
          : await bff<{ id: string }>('/bff/api/admin/units', { body });
        setBusy(false);
        if (!res.ok) return setError(res.error);
        setDone(unit ? t.saved : t.created);
        if (!unit) {
          form.reset();
          const id = (res.data as { id?: string } | null)?.id;
          if (id) return router.push(`/appointments/manage?unit=${encodeURIComponent(id)}`);
        }
        router.refresh();
      }}
    >
      {problem ? (
        <Banner tone="error" role="alert">
          {problem}
        </Banner>
      ) : null}
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      {done ? <Banner tone="success">{done}</Banner> : null}
      <TextField id={`${idp}-name`} name="name" label={t.name} hint={t.nameHint} defaultValue={unit?.name} required maxLength={120} />
      <TextField id={`${idp}-description`} name="description" label={t.description} defaultValue={unit?.description ?? ''} maxLength={1000} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${idp}-address`} name="address" label={t.address} defaultValue={unit?.address ?? ''} maxLength={300} />
        <TextField id={`${idp}-phone`} name="phone" type="tel" label={t.phone} defaultValue={unit?.phone ?? ''} maxLength={32} />
      </div>
      <TextField id={`${idp}-source`} name="source" label={t.source} hint={t.sourceHint} defaultValue={unit?.source ?? ''} maxLength={300} />
      {unit ? <Checkbox name="active" label={t.active} defaultChecked={unit.active} /> : null}
      <div>
        <Button type="submit" disabled={busy} aria-busy={busy}>
          {unit ? t.save : t.create}
        </Button>
      </div>
    </form>
  );
}

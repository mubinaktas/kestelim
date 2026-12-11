'use client';

import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { tr } from '@/messages/tr';

const t = tr.appointments.manage.generate;

/** Opens slots from the saved plan right away (`POST …/slots/generate`); the nightly job does the same (K-031). */
export function GenerateSlots({ serviceId }: { serviceId: string }) {
  const [error, setError] = useState<ApiError | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [created, setCreated] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={t.title}
      onSubmit={async (e) => {
        e.preventDefault();
        const raw = String(new FormData(e.currentTarget).get('days') ?? '').trim();
        setError(null);
        setCreated(null);
        const days = raw ? Number(raw) : undefined;
        if (days !== undefined && (!Number.isInteger(days) || days < 1 || days > 180)) return setProblem(t.daysInvalid);
        setProblem(null);
        setBusy(true);
        const res = await bff<{ created: number }>(`/bff/api/admin/services/${encodeURIComponent(serviceId)}/slots/generate`, { body: days ? { days } : {} });
        setBusy(false);
        if (!res.ok) return setError(res.error);
        setCreated(res.data?.created ?? 0);
      }}
    >
      <div className="flex flex-wrap items-end gap-3">
        <TextField id="gen-days" name="days" type="number" inputMode="numeric" min={1} max={180} label={t.days} hint={t.daysHint} className="w-40" />
        <Button type="submit" disabled={busy} aria-busy={busy}>
          {busy ? t.running : t.submit}
        </Button>
      </div>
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
      {created !== null ? <Banner tone={created ? 'success' : 'info'}>{created ? t.done.replace('{n}', String(created)) : t.none}</Banner> : null}
    </form>
  );
}

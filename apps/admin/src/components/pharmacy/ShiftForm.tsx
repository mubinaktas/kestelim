'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { addDays, checkShift, istanbulParts, istanbulToIso } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';
import type { AdminPharmacy, AdminShift } from './types';

const t = tr.pharmacy;

/** New manual shift (with pharmacy choice) or new hours for an existing manual shift. */
export function ShiftForm({ day, pharmacies, shift, onDone }: { day: string; pharmacies?: AdminPharmacy[]; shift?: AdminShift; onDone?: () => void }) {
  const router = useRouter();
  const start = shift ? istanbulParts(shift.startsAt) : { date: day, time: '' };
  const end = shift ? istanbulParts(shift.endsAt) : { date: addDays(day, 1), time: '' };
  const [error, setError] = useState<ApiError | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const idp = shift ? `shift-${shift.id}` : 'new-shift';

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const startsAt = istanbulToIso(String(d.get('startDate')), String(d.get('startTime')));
        const endsAt = istanbulToIso(String(d.get('endDate')), String(d.get('endTime')));
        const p = checkShift(startsAt, endsAt);
        setError(null);
        setProblem(p ? t.problems[p] : null);
        if (p) return;
        const pharmacyId = String(d.get('pharmacyId') ?? '');
        if (!shift && !pharmacyId) return setProblem(t.problems.INCOMPLETE);
        setBusy(true);
        const res = shift
          ? await bff(`/bff/api/admin/pharmacy-shifts/${shift.id}`, { method: 'PATCH', body: { startsAt, endsAt } })
          : await bff('/bff/api/admin/pharmacy-shifts', { body: { pharmacyId, startsAt, endsAt } });
        setBusy(false);
        if (!res.ok) return setError(res.error);
        onDone?.();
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
      {pharmacies ? (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${idp}-pharmacy`} className="text-sm font-semibold text-on-surface">
            {t.shiftPharmacy}
          </label>
          <select id={`${idp}-pharmacy`} name="pharmacyId" required defaultValue="" className="min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface">
            <option value="">{t.choose}</option>
            {pharmacies.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${idp}-sd`} name="startDate" type="date" label={t.startDate} defaultValue={start.date} required />
        <TextField id={`${idp}-st`} name="startTime" type="time" label={t.startTime} defaultValue={start.time} hint={t.timeHint} required />
        <TextField id={`${idp}-ed`} name="endDate" type="date" label={t.endDate} defaultValue={end.date} required />
        <TextField id={`${idp}-et`} name="endTime" type="time" label={t.endTime} defaultValue={end.time} required />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={busy} aria-busy={busy}>
          {t.saveShift}
        </Button>
        {onDone && shift ? (
          <Button variant="secondary" onClick={onDone}>
            {t.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

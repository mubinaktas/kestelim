'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { closureRange } from '@/lib/appointments/manage';
import { bff } from '@/lib/bff-client';
import { formatDateTime } from '@/lib/format';
import { tr } from '@/messages/tr';

const t = tr.appointments.manage.closure;
const selectClass = 'min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';

type Pending = { startsAt: string; endsAt: string; reason: string; serviceId?: string };

/**
 * Closure of a unit or one service (`POST /admin/slot-exceptions`, K-032): slots close, bookings in the range are
 * cancelled and citizens notified. It cannot be undone, so the exact range is shown once more before it runs (§9).
 */
export function ClosureForm({ unitId, services, today }: { unitId: string; services: Array<{ id: string; name: string }>; today: string }) {
  const router = useRouter();
  const [pending, setPending] = useState<Pending | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [formKey, setFormKey] = useState(0);

  return (
    <div className="flex flex-col gap-4">
      <form
        key={formKey}
        noValidate
        className="flex flex-col gap-4"
        aria-label={t.title}
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          const text = (k: string) => String(d.get(k) ?? '');
          setError(null);
          setDone(null);
          const r = closureRange({ fromDate: text('fromDate'), fromTime: text('fromTime'), toDate: text('toDate'), toTime: text('toTime'), reason: text('reason') });
          if ('problem' in r) {
            setPending(null);
            return setProblem(t.problems[r.problem]);
          }
          setProblem(null);
          setPending({ ...r, serviceId: text('serviceId') || undefined });
        }}
        onChange={() => setPending(null)}
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="cl-scope" className="text-sm font-semibold text-on-surface">
            {t.scope}
          </label>
          <select id="cl-scope" name="serviceId" defaultValue="" className={selectClass}>
            <option value="">{t.wholeUnit}</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="cl-from-date" name="fromDate" type="date" min={today} label={t.fromDate} required />
          <TextField id="cl-from-time" name="fromTime" type="time" label={t.fromTime} hint={t.fromTimeHint} />
          <TextField id="cl-to-date" name="toDate" type="date" min={today} label={t.toDate} hint={t.toDateHint} />
          <TextField id="cl-to-time" name="toTime" type="time" label={t.toTime} hint={t.toTimeHint} />
        </div>
        <TextField id="cl-reason" name="reason" label={t.reason} hint={t.reasonHint} maxLength={300} required />
        <div>
          <Button type="submit" variant="secondary">
            {t.submit}
          </Button>
        </div>
      </form>

      {problem ? (
        <Banner tone="error" role="alert">
          {problem}
        </Banner>
      ) : null}
      {pending ? (
        <div className="flex flex-col gap-3" role="group" aria-labelledby="cl-confirm">
          <div id="cl-confirm">
            <Banner tone="warning">{t.confirm.replace('{range}', `${formatDateTime(pending.startsAt)} – ${formatDateTime(pending.endsAt)}`)}</Banner>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              autoFocus
              disabled={busy}
              aria-busy={busy}
              onClick={async () => {
                setBusy(true);
                const res = await bff<{ closedSlots: number; cancelledAppointments: number }>('/bff/api/admin/slot-exceptions', {
                  body: { unitId, ...pending },
                });
                setBusy(false);
                if (!res.ok) return setError(res.error);
                setPending(null);
                router.refresh();
                setFormKey((k) => k + 1);
                setDone(t.done.replace('{slots}', String(res.data?.closedSlots ?? 0)).replace('{cancelled}', String(res.data?.cancelledAppointments ?? 0)));
              }}
            >
              {tr.staff.actions.confirm}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => setPending(null)}>
              {tr.staff.actions.cancel}
            </Button>
          </div>
        </div>
      ) : null}
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      {done ? <Banner tone="success">{done}</Banner> : null}
    </div>
  );
}

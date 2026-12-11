'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { EmptyState } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TextField } from '@/components/ui/TextField';
import { canMarkNoShow, checkInRequest, daySummary, statusTone, type DeskAppointment } from '@/lib/appointments/desk';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { istanbulParts } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';

const t = tr.appointments;
const hhmm = (iso: string) => istanbulParts(iso).time;

type CheckedIn = { citizen?: { fullName?: string | null }; startsAt?: string; service?: { name?: string } };

/** Daily list + check-in box for the desk (K-074). Every action re-reads the list from the API. */
export function DeskBoard({ rows, isToday }: { rows: DeskAppointment[]; isToday: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const s = daySummary(rows);

  const act = async (path: string, body?: unknown, okText?: string) => {
    setError(null);
    setProblem(null);
    setDone(null);
    const res = await bff(path, { body });
    if (!res.ok) {
      setError(res.error);
      if (res.error.code === 'APPOINTMENT_NOT_ACTIVE') router.refresh();
      return false;
    }
    if (okText) setDone(okText);
    router.refresh();
    return true;
  };

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="checkin" className="flex flex-col gap-3 rounded-lg border border-outline-variant bg-surface-lowest p-5">
        <h2 id="checkin" className="text-xl font-semibold text-on-surface">
          {t.checkIn.title}
        </h2>
        {isToday ? (
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const req = checkInRequest(input.current?.value ?? '', rows);
              setDone(null);
              setError(null);
              if ('error' in req) return setProblem(req.error === 'EMPTY' ? t.checkIn.empty : t.checkIn.noMatch);
              setProblem(null);
              setBusy(true);
              const res = await bff<CheckedIn>('/bff/api/admin/appointments/check-in', { body: req });
              setBusy(false);
              if (!res.ok) return setError(res.error);
              const name = res.data.citizen?.fullName ?? '';
              setDone(
                t.checkIn.done
                  .replace('{name}', name)
                  .replace('{time}', res.data.startsAt ? hhmm(res.data.startsAt) : '')
                  .replace('{service}', res.data.service?.name ?? ''),
              );
              if (input.current) input.current.value = '';
              input.current?.focus();
              router.refresh();
            }}
          >
            <div className="min-w-64 flex-1">
              <TextField ref={input} id="checkin-input" label={t.checkIn.label} hint={t.checkIn.hint} autoComplete="off" autoCapitalize="characters" spellCheck={false} autoFocus />
            </div>
            <Button type="submit" disabled={busy} aria-busy={busy}>
              {t.checkIn.submit}
            </Button>
          </form>
        ) : (
          <Banner tone="info">{t.checkIn.onlyToday}</Banner>
        )}
        <div aria-live="polite" className="flex flex-col gap-2">
          {done ? <Banner tone="success">{done}</Banner> : null}
          {problem ? <Banner tone="warning">{problem}</Banner> : null}
          {error ? (
            <Banner tone="error" role="alert">
              {errorMessage(error)}
            </Banner>
          ) : null}
        </div>
      </section>

      <p className="text-base text-on-surface-variant">
        {t.summary
          .replace('{total}', String(s.total))
          .replace('{waiting}', String(s.waiting))
          .replace('{done}', String(s.done))
          .replace('{noShow}', String(s.noShow))
          .replace('{cancelled}', String(s.cancelled))}
      </p>

      {rows.length === 0 ? (
        <EmptyState>{t.empty}</EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 rounded-lg border border-outline-variant bg-surface-lowest p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-lg font-semibold text-on-surface">
                    {hhmm(r.startsAt)} · {r.citizen.fullName ?? '—'}
                  </p>
                  <p className="text-sm text-on-surface">{r.service.name}</p>
                  <p className="text-sm text-on-surface-variant">
                    {t.table.phone}: <a href={`tel:${r.citizen.phone}`} className="underline">{r.citizen.phone}</a> · {t.table.code}:{' '}
                    <span className="font-mono">{r.code}</span>
                    {t.channel[r.channel] ? ` · ${t.channel[r.channel]}` : ''}
                  </p>
                  {r.note ? <p className="text-sm text-on-surface-variant">{r.note}</p> : null}
                </div>
                <StatusBadge tone={statusTone(r.status)}>{t.status[r.status] ?? r.status}</StatusBadge>
              </div>
              {r.status === 'BOOKED' ? (
                cancelling === r.id ? (
                  <form
                    className="flex flex-col gap-3"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const reason = String(new FormData(e.currentTarget).get('reason') ?? '').trim();
                      if (!reason) return setProblem(t.cancelReasonRequired);
                      if (await act(`/bff/api/admin/appointments/${r.id}/cancel`, { reason }, t.cancelDone)) setCancelling(null);
                    }}
                  >
                    <TextField id={`reason-${r.id}`} name="reason" label={t.cancelReason} required maxLength={300} autoFocus />
                    <div className="flex flex-wrap gap-3">
                      <Button type="submit">{t.cancelConfirm}</Button>
                      <Button variant="secondary" onClick={() => setCancelling(null)}>
                        {tr.staff.actions.cancel}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-start gap-3">
                    {canMarkNoShow(r) ? (
                      <ConfirmAction label={t.noShow} question={t.noShowConfirm} onConfirm={async () => void (await act(`/bff/api/admin/appointments/${r.id}/no-show`))} />
                    ) : null}
                    <Button variant="secondary" onClick={() => setCancelling(r.id)}>
                      {t.cancel}
                    </Button>
                  </div>
                )
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

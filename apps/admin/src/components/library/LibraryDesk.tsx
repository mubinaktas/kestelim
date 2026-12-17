'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import type { Tone } from '@/components/ui/Banner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { daySummary, libraryCheckIn, type LibraryReservation } from '@/lib/library/desk';
import { istanbulParts } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';

const t = tr.library;
const hhmm = (iso: string) => istanbulParts(iso).time;
const TONE: Record<string, Tone> = { BOOKED: 'info', CHECKED_IN: 'success', COMPLETED: 'neutral', CANCELLED: 'neutral', RELEASED_NO_SHOW: 'warning' };

/** Library day list + door check-in (K-033, K-078). The list re-reads from the API after every check-in. */
export function LibraryDesk({ rows, isToday }: { rows: LibraryReservation[]; isToday: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const s = daySummary(rows);

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="lib-checkin" className="flex flex-col gap-3 rounded-lg border border-outline-variant bg-surface-lowest p-5">
        <h2 id="lib-checkin" className="text-xl font-semibold text-on-surface">
          {t.checkIn.title}
        </h2>
        {isToday ? (
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setDone(null);
              setError(null);
              const req = libraryCheckIn(input.current?.value ?? '', rows);
              if ('error' in req) return setProblem(req.error === 'EMPTY' ? t.checkIn.empty : req.error === 'APPOINTMENT_QR' ? t.checkIn.appointmentQr : t.checkIn.noMatch);
              setProblem(null);
              setBusy(true);
              const res = await bff<{ resource?: { name?: string } }>('/bff/api/admin/library/check-in', { body: req });
              setBusy(false);
              if (!res.ok) {
                setError(res.error);
                if (res.error.code === 'APPOINTMENT_NOT_ACTIVE') router.refresh();
                return;
              }
              setDone(t.checkIn.done.replace('{resource}', res.data?.resource?.name ?? '').replace('{time}', hhmm(new Date().toISOString())));
              if (input.current) input.current.value = '';
              input.current?.focus();
              router.refresh();
            }}
          >
            <div className="min-w-64 flex-1">
              <TextField ref={input} id="lib-code" name="code" label={t.checkIn.label} hint={t.checkIn.hint} autoComplete="off" autoFocus />
            </div>
            <Button type="submit" disabled={busy} aria-busy={busy}>
              {t.checkIn.submit}
            </Button>
          </form>
        ) : (
          <p className="text-on-surface-variant">{t.checkIn.onlyToday}</p>
        )}
        <div aria-live="polite" className="flex flex-col gap-2">
          {problem ? <Banner tone="error">{problem}</Banner> : null}
          {error ? <Banner tone="error">{errorMessage(error)}</Banner> : null}
          {done ? <Banner tone="success">{done}</Banner> : null}
        </div>
      </section>

      <p className="text-base text-on-surface-variant">
        {t.summary
          .replace('{total}', String(s.total))
          .replace('{waiting}', String(s.waiting))
          .replace('{inside}', String(s.inside))
          .replace('{done}', String(s.done))
          .replace('{released}', String(s.released))
          .replace('{cancelled}', String(s.cancelled))}
      </p>
      {rows.length ? (
        <ul className="flex flex-col gap-3" aria-label={t.tabs.desk}>
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface-lowest p-4 shadow-sm">
              <div className="flex flex-col gap-1">
                <span className="text-lg font-semibold text-on-surface">
                  {hhmm(r.startsAt)}–{hhmm(r.endsAt)} · {r.resource.name}
                  {r.resource.zone ? ` (${r.resource.zone})` : ''}
                </span>
                <span className="text-base text-on-surface-variant">
                  {r.citizen.fullName ?? t.noName} · <span className="font-mono">{r.code}</span>
                  {r.checkedInAt ? ` · ${t.checkedInAt.replace('{time}', hhmm(r.checkedInAt))}` : ''}
                </span>
              </div>
              <StatusBadge tone={TONE[r.status] ?? 'neutral'}>{t.status[r.status] ?? r.status}</StatusBadge>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-md bg-surface-low px-4 py-6 text-center text-on-surface-variant">{t.empty}</p>
      )}
    </div>
  );
}

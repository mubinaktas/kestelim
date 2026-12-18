'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { cardClass, Disclosure, Status, text, useAction } from '@/components/content/kit';
import { EmptyState } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Tone } from '@/components/ui/Banner';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { dayLabel } from '@/lib/content/rules';
import { attendanceRate, checkEventEdit, checkNewEvent, eventCheckIn, eventPhase, isChangeable, registrationSummary, seatsTaken, sortRegistrations, statusCounts, type EventPhase, type EventRegistration, type LibraryEvent, type LibraryEventDetailView } from '@/lib/library/events';
import { formatDateTime } from '@/lib/format';
import { istanbulParts, istanbulToIso } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';

const t = tr.library.events;
const PHASE_TONE: Record<EventPhase, Tone> = { OPEN: 'success', NOT_YET_OPEN: 'info', FULL: 'warning', ONGOING: 'info', ENDED: 'neutral', CANCELLED: 'error' };
const REG_TONE: Record<string, Tone> = { REGISTERED: 'info', WAITLISTED: 'warning', ATTENDED: 'success', NO_SHOW: 'neutral', CANCELLED: 'neutral', EVENT_CANCELLED: 'neutral', EXPIRED: 'neutral' };

export function whenLine(e: Pick<LibraryEvent, 'startsAt' | 'endsAt'>): string {
  const s = istanbulParts(e.startsAt);
  return t.when.replace('{date}', dayLabel(s.date)).replace('{from}', s.time).replace('{to}', istanbulParts(e.endsAt).time);
}

export function seatsLine(e: LibraryEvent): string {
  return t.seats.replace('{capacity}', String(e.capacity)).replace('{left}', String(e.seatsLeft)).replace('{waiting}', String(e.waitlistLength)).replace('{waitCap}', String(e.waitlistCapacity));
}

export function PhaseBadge({ event }: { event: LibraryEvent }) {
  const phase = eventPhase(event);
  return <StatusBadge tone={PHASE_TONE[phase]}>{t.phases[phase]}</StatusBadge>;
}

/** New event (`POST /admin/library/units/{unitId}/events`); times are typed in Türkiye time. */
function NewEventForm({ unitId }: { unitId: string }) {
  const a = useAction();
  return (
    <form
      noValidate
      aria-label={t.create}
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const date = text(d, 'date');
        const startsAt = istanbulToIso(date, text(d, 'from'));
        const endsAt = istanbulToIso(date, text(d, 'to'));
        const opensDate = text(d, 'opensDate');
        const opensAt = opensDate ? istanbulToIso(opensDate, text(d, 'opensTime') || '00:00') : null;
        const draft = { title: text(d, 'title'), startsAt, endsAt, capacity: text(d, 'capacity'), waitlistCapacity: text(d, 'waitlist'), maxSeats: text(d, 'maxSeats'), opensAt };
        const problem = checkNewEvent(draft);
        if (problem) return a.fail(t.problems[problem]);
        const body: Record<string, unknown> = { title: draft.title, startsAt, endsAt, capacity: Number(draft.capacity) };
        for (const k of ['description', 'place', 'audienceNote'] as const) if (text(d, k)) body[k] = text(d, k);
        if (draft.waitlistCapacity) body.waitlistCapacity = Number(draft.waitlistCapacity);
        if (draft.maxSeats) body.maxSeatsPerRegistration = Number(draft.maxSeats);
        if (opensAt) body.registrationOpensAt = opensAt;
        if (await a.run(() => bff(`/bff/api/admin/library/units/${encodeURIComponent(unitId)}/events`, { body }), { message: t.created })) form.reset();
      }}
    >
      <Status a={a} />
      <TextField id="lev-new-title" name="title" label={t.titleField} maxLength={120} required />
      <TextArea id="lev-new-desc" name="description" label={t.description} rows={3} maxLength={2000} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id="lev-new-place" name="place" label={t.place} hint={t.placeHint} maxLength={120} />
        <TextField id="lev-new-aud" name="audienceNote" label={t.audience} hint={t.audienceHint} maxLength={200} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField id="lev-new-date" name="date" type="date" label={t.date} hint={t.timeHint} />
        <TextField id="lev-new-from" name="from" type="time" label={t.from} />
        <TextField id="lev-new-to" name="to" type="time" label={t.to} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField id="lev-new-cap" name="capacity" label={t.capacity} inputMode="numeric" />
        <TextField id="lev-new-wait" name="waitlist" label={t.waitlist} hint={t.waitlistHint} inputMode="numeric" />
        <TextField id="lev-new-max" name="maxSeats" label={t.maxSeats} hint={t.maxSeatsHint} inputMode="numeric" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id="lev-new-odate" name="opensDate" type="date" label={t.opensDate} hint={t.opensHint} />
        <TextField id="lev-new-otime" name="opensTime" type="time" label={t.opensTime} />
      </div>
      <div>
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.create}
        </Button>
      </div>
    </form>
  );
}

export function LibraryEventList({ unitId, events }: { unitId: string; events: LibraryEvent[] }) {
  return (
    <div className="flex flex-col gap-4">
      <Disclosure summary={t.add}>
        <NewEventForm unitId={unitId} />
      </Disclosure>
      {events.length ? (
        <ul className="flex flex-col gap-3">
          {events.map((e) => (
            <li key={e.id} className={cardClass} aria-labelledby={`lev-${e.id}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 id={`lev-${e.id}`} className="text-lg font-semibold text-on-surface">
                    {e.title}
                  </h3>
                  <p className="text-sm text-on-surface">{[whenLine(e), e.place].filter(Boolean).join(' · ')}</p>
                  <p className="text-sm text-on-surface-variant">{seatsLine(e)}</p>
                  {e.cancelReason ? <p className="text-sm text-on-surface">{t.cancelledLine.replace('{reason}', e.cancelReason)}</p> : null}
                </div>
                <PhaseBadge event={e} />
              </div>
              <div>
                <Link href={`/library/events/${encodeURIComponent(e.id)}?unit=${encodeURIComponent(unitId)}`} className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-4 font-semibold text-primary hover:bg-surface-low">
                  {t.details}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>{t.empty}</EmptyState>
      )}
      <p className="text-sm text-on-surface-variant">{t.olderHint}</p>
    </div>
  );
}

function EditEvent({ event, onDone }: { event: LibraryEvent; onDone: () => void }) {
  const a = useAction();
  const taken = seatsTaken(event);
  return (
    <form
      noValidate
      aria-label={t.save}
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const draft = { title: text(d, 'title'), capacity: text(d, 'capacity'), waitlistCapacity: text(d, 'waitlist') };
        const problem = checkEventEdit(draft, taken);
        if (problem) return a.fail(t.problems[problem].replace('{taken}', String(taken)));
        const body = { title: draft.title, description: text(d, 'description'), place: text(d, 'place'), audienceNote: text(d, 'audienceNote'), capacity: Number(draft.capacity), waitlistCapacity: Number(draft.waitlistCapacity) };
        if (await a.run(() => bff(`/bff/api/admin/library/events/${event.id}`, { method: 'PATCH', body }), { message: t.saved })) onDone();
      }}
    >
      <Status a={a} />
      <p className="text-sm text-on-surface-variant">{t.editHint}</p>
      <TextField id="lev-ed-title" name="title" label={t.titleField} defaultValue={event.title} maxLength={120} />
      <TextArea id="lev-ed-desc" name="description" label={t.description} rows={3} defaultValue={event.description ?? ''} maxLength={2000} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id="lev-ed-place" name="place" label={t.place} defaultValue={event.place ?? ''} maxLength={120} />
        <TextField id="lev-ed-aud" name="audienceNote" label={t.audience} defaultValue={event.audienceNote ?? ''} maxLength={200} />
        <TextField id="lev-ed-cap" name="capacity" label={t.capacity} defaultValue={String(event.capacity)} inputMode="numeric" />
        <TextField id="lev-ed-wait" name="waitlist" label={t.waitlist} defaultValue={String(event.waitlistCapacity)} inputMode="numeric" />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.save}
        </Button>
        <Button variant="secondary" onClick={onDone}>
          {t.close}
        </Button>
      </div>
    </form>
  );
}

function CancelEvent({ event, onCancelled }: { event: LibraryEvent; onCancelled: (notified: number) => void }) {
  const a = useAction();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  if (!asking) return <Button variant="secondary" onClick={() => setAsking(true)}>{t.cancel}</Button>;
  const ok = reason.trim().length >= 3 && reason.trim().length <= 300;
  return (
    <div className="flex w-full flex-col gap-3" role="group" aria-label={t.cancel}>
      <Status a={a} />
      <TextField id="lev-cancel" label={t.cancelReason} hint={t.cancelReasonHint} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
      <div className="flex flex-wrap gap-3">
        {ok ? (
          <ConfirmAction
            label={t.cancelSend}
            question={t.cancelConfirm}
            busy={a.busy}
            onConfirm={async () => void (await a.run<{ notified?: number }>(() => bff(`/bff/api/admin/library/events/${event.id}/cancel`, { body: { reason: reason.trim() } }), { after: (r) => onCancelled(r?.notified ?? 0) }))}
          />
        ) : (
          <Button variant="secondary" onClick={() => a.fail(t.problems.CANCEL_REASON)}>
            {t.cancelSend}
          </Button>
        )}
        <Button variant="secondary" onClick={() => setAsking(false)}>
          {t.close}
        </Button>
      </div>
    </div>
  );
}

function DoorCheckIn({ regs, closed }: { regs: EventRegistration[]; closed: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const c = t.checkIn;
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState<string | null>(null);
  if (closed) return <p className="text-on-surface-variant">{c.closed}</p>;
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setProblem(null);
        setError(null);
        setDone(null);
        const req = eventCheckIn(input.current?.value ?? '', regs);
        if ('error' in req) return setProblem({ EMPTY: c.empty, NO_MATCH: c.noMatch, WRONG_QR: c.wrongQr, ALREADY_IN: c.alreadyIn }[req.error]);
        setBusy(true);
        const res = await bff<{ id: string; seats: number }>('/bff/api/admin/library/events/check-in', { body: req });
        setBusy(false);
        if (!res.ok) {
          if (res.error.code === 'APPOINTMENT_NOT_ACTIVE') {
            setProblem(c.notActive);
            router.refresh();
          } else setError(res.error);
          return;
        }
        const who = regs.find((r) => r.id === res.data?.id);
        setDone(c.done.replace('{name}', who?.citizen.fullName ?? t.noName).replace('{seats}', String(res.data?.seats ?? who?.seats ?? 1)));
        if (input.current) input.current.value = '';
        input.current?.focus();
        router.refresh();
      }}
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-64 flex-1">
          <TextField ref={input} id="lev-code" name="code" label={c.label} hint={c.hint} autoComplete="off" />
        </div>
        <Button type="submit" disabled={busy} aria-busy={busy}>
          {c.submit}
        </Button>
      </div>
      <div aria-live="polite" className="flex flex-col gap-2">
        {problem ? <Banner tone="error">{problem}</Banner> : null}
        {error ? <Banner tone="error">{errorMessage(error)}</Banner> : null}
        {done ? <Banner tone="success">{done}</Banner> : null}
      </div>
    </form>
  );
}

/** One event: edit, cancel, door check-in and the attendee list (names only, no phone numbers — §10.1). */
/** Counts per registration status from the single-event read (K-117): the event's own report, also for past events. */
function EventCounts({ event }: { event: LibraryEventDetailView }) {
  const rows = statusCounts(event.registrationsByStatus);
  const rate = attendanceRate(event.registrationsByStatus);
  return (
    <section className={cardClass} aria-labelledby="lev-counts">
      <h2 id="lev-counts" className="text-xl font-semibold text-on-surface">
        {t.counts.title}
      </h2>
      <p className="text-sm text-on-surface-variant">{t.counts.hint}</p>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[24rem] text-left text-base">
            <caption className="sr-only">{t.counts.title}</caption>
            <thead>
              <tr className="border-b border-outline-variant">
                <th scope="col" className="py-2 font-semibold">
                  {t.counts.status}
                </th>
                <th scope="col" className="py-2 text-right font-semibold">
                  {t.counts.people}
                </th>
                <th scope="col" className="py-2 text-right font-semibold">
                  {t.counts.seats}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.status} className="border-b border-outline-variant last:border-0">
                  <th scope="row" className="py-2 pr-3 font-normal">
                    {t.regStatus[r.status] ?? r.status}
                  </th>
                  <td className="py-2 text-right tabular-nums">{r.registrations}</td>
                  <td className="py-2 text-right tabular-nums">{r.seats}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState>{t.regEmpty}</EmptyState>
      )}
      {rate !== null ? <p className="text-base font-semibold text-on-surface">{t.counts.attendance.replace('{pct}', String(rate))}</p> : null}
      <p className="text-sm text-on-surface-variant">{t.counts.stamps.replace('{created}', formatDateTime(event.createdAt)).replace('{updated}', formatDateTime(event.updatedAt))}</p>
    </section>
  );
}

export function LibraryEventDetail({ event, regs }: { event: LibraryEventDetailView; regs: EventRegistration[] }) {
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const phase = eventPhase(event);
  const changeable = isChangeable(phase);
  const sum = registrationSummary(regs);
  return (
    <div className="flex flex-col gap-5">
      <section className={cardClass} aria-labelledby="lev-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="lev-title" className="text-2xl font-semibold text-on-surface">
              {event.title}
            </h2>
            <p className="text-base text-on-surface">{[whenLine(event), event.place].filter(Boolean).join(' · ')}</p>
            <p className="text-sm text-on-surface-variant">
              {[seatsLine(event), t.perRegistration.replace('{n}', String(event.maxSeatsPerRegistration)), event.registrationOpensAt ? t.opensLine.replace('{when}', formatDateTime(event.registrationOpensAt)) : null, event.audienceNote].filter(Boolean).join(' · ')}
            </p>
            {event.description ? <p className="mt-2 whitespace-pre-line text-base text-on-surface">{event.description}</p> : null}
            {event.cancelReason ? <p className="text-sm text-on-surface">{t.cancelledLine.replace('{reason}', event.cancelReason)}</p> : null}
          </div>
          <PhaseBadge event={event} />
        </div>
        {notice ? (
          <Banner tone="success" role="status">
            {notice}
          </Banner>
        ) : null}
        {changeable ? (
          editing ? (
            <EditEvent event={event} onDone={() => setEditing(false)} />
          ) : (
            <div className="flex flex-wrap items-start gap-3">
              <Button variant="secondary" onClick={() => setEditing(true)}>
                {t.edit}
              </Button>
              <CancelEvent event={event} onCancelled={(n) => setNotice(t.cancelled.replace('{count}', String(n)))} />
            </div>
          )
        ) : null}
      </section>
      <EventCounts event={event} />
      <section className={cardClass} aria-labelledby="lev-checkin">
        <h2 id="lev-checkin" className="text-xl font-semibold text-on-surface">
          {t.checkIn.title}
        </h2>
        <DoorCheckIn regs={regs} closed={!changeable} />
      </section>
      <section className="flex flex-col gap-3" aria-labelledby="lev-regs">
        <h2 id="lev-regs" className="text-xl font-semibold text-on-surface">
          {t.registrations}
        </h2>
        <p className="text-base text-on-surface-variant">{t.regSummary.replace('{registered}', String(sum.registeredSeats)).replace('{attended}', String(sum.attendedSeats)).replace('{waiting}', String(sum.waitingPeople))}</p>
        {regs.length ? (
          <ul className="flex flex-col gap-2">
            {sortRegistrations(regs).map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-outline-variant bg-surface-lowest p-3">
                <div className="min-w-0">
                  <p className="text-base text-on-surface">{t.regLine.replace('{name}', r.citizen.fullName ?? t.noName).replace('{seats}', String(r.seats)).replace('{code}', r.code)}</p>
                  <p className="text-sm text-on-surface-variant">
                    {[r.promotedAt ? t.promoted.replace('{when}', formatDateTime(r.promotedAt)) : null, r.checkedInAt ? t.checkedIn.replace('{time}', istanbulParts(r.checkedInAt).time) : null].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <StatusBadge tone={REG_TONE[r.status] ?? 'neutral'}>{t.regStatus[r.status] ?? r.status}</StatusBadge>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>{t.regEmpty}</EmptyState>
        )}
      </section>
    </div>
  );
}

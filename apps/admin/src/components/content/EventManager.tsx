'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/shell/States';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { bff } from '@/lib/bff-client';
import { eventState, istanbulInstant } from '@/lib/content/faz4';
import { isPicture } from '@/lib/content/pictures';
import { isPhone } from '@/lib/content/rules';
import type { AdminEvent, NeighborhoodOption } from '@/lib/content/types';
import { formatDateTime } from '@/lib/format';
import { istanbulParts } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';
import { cardClass, Disclosure, PictureField, SelectField, Status, text, Thumb, useAction } from './kit';

const t = tr.content.events;
const c = tr.content.common;
const stateTone = { DRAFT: 'neutral', PUBLISHED: 'success', CANCELLED: 'error', ENDED: 'neutral' } as const;

/** Create or edit an event (`/admin/events`); times are typed in Türkiye time. Published events cannot be unpublished. */
export function EventForm({ event, neighborhoods, onDone }: { event?: AdminEvent; neighborhoods: NeighborhoodOption[]; onDone?: () => void }) {
  const a = useAction();
  const idp = event ? `ev-${event.id}` : 'ev-new';
  const start = event ? istanbulParts(event.startsAt) : null;
  const end = event?.endsAt ? istanbulParts(event.endsAt) : null;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={t.save}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const title = text(d, 'title');
        const description = text(d, 'description');
        const venueName = text(d, 'venueName');
        const organizer = text(d, 'organizer');
        const source = text(d, 'source');
        const phone = text(d, 'contactPhone');
        const url = text(d, 'externalUrl');
        if (title.length < 3) return a.fail(t.problems.TITLE);
        if (description.length < 3) return a.fail(t.problems.DESCRIPTION);
        if (venueName.length < 2) return a.fail(t.problems.VENUE);
        if (organizer.length < 2) return a.fail(t.problems.ORGANIZER);
        const startsAt = istanbulInstant(text(d, 'startDate'), text(d, 'startTime'), 'start');
        if (!startsAt || !text(d, 'startTime')) return a.fail(t.problems.START);
        const endDate = text(d, 'endDate');
        const endsAt = endDate ? istanbulInstant(endDate, text(d, 'endTime'), 'end') : null;
        if (endDate && (!endsAt || Date.parse(endsAt) <= Date.parse(startsAt))) return a.fail(t.problems.END_ORDER);
        if (source.length < 3) return a.fail(t.problems.SOURCE);
        if (phone && !isPhone(phone)) return a.fail(t.problems.PHONE);
        if (url && !/^https?:\/\/\S+$/.test(url)) return a.fail(t.problems.URL);
        const imageUrl = text(d, 'imageUrl');
        if (imageUrl && !isPicture(imageUrl)) return a.fail(c.problems.PICTURE);
        const body: Record<string, unknown> = {
          title,
          description,
          category: text(d, 'category'),
          venueName,
          address: text(d, 'address') || null,
          neighborhoodId: text(d, 'neighborhoodId') || null,
          startsAt,
          endsAt,
          organizer,
          isFree: d.get('isFree') === 'on',
          priceNote: text(d, 'priceNote') || null,
          contactPhone: phone || null,
          externalUrl: url || null,
          imageUrl: imageUrl || null,
          source,
        };
        if (!event && d.get('published') === 'on') body.published = true;
        const ok = await a.run(() => (event ? bff(`/bff/api/admin/events/${event.id}`, { method: 'PATCH', body }) : bff('/bff/api/admin/events', { body })), { message: c.saved });
        if (ok) {
          if (!event) form.reset();
          onDone?.();
        }
      }}
    >
      <Status a={a} />
      <TextField id={`${idp}-title`} name="title" label={t.titleField} defaultValue={event?.title} maxLength={150} required />
      <TextArea id={`${idp}-desc`} name="description" label={t.description} rows={4} defaultValue={event?.description} maxLength={5000} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField id={`${idp}-cat`} name="category" label={t.category} defaultValue={event?.category ?? 'CULTURE_ART'}>
          {Object.entries(t.categories).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </SelectField>
        <SelectField id={`${idp}-hood`} name="neighborhoodId" label={t.neighborhood} defaultValue={event?.neighborhood?.id ?? ''}>
          <option value="">{c.none}</option>
          {neighborhoods.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </SelectField>
        <TextField id={`${idp}-venue`} name="venueName" label={t.venue} defaultValue={event?.venueName} maxLength={150} required />
        <TextField id={`${idp}-addr`} name="address" label={t.address} defaultValue={event?.address ?? ''} maxLength={300} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${idp}-sd`} name="startDate" type="date" label={t.startDate} defaultValue={start?.date} />
        <TextField id={`${idp}-st`} name="startTime" type="time" label={t.startTime} defaultValue={start?.time ?? '19:00'} />
        <TextField id={`${idp}-ed`} name="endDate" type="date" label={t.endDate} hint={t.timeHint} defaultValue={end?.date} />
        <TextField id={`${idp}-et`} name="endTime" type="time" label={t.endTime} defaultValue={end?.time} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${idp}-org`} name="organizer" label={t.organizer} defaultValue={event?.organizer} maxLength={150} required />
        <TextField id={`${idp}-phone`} name="contactPhone" label={t.phone} defaultValue={event?.contactPhone ?? ''} inputMode="tel" maxLength={20} />
        <TextField id={`${idp}-price`} name="priceNote" label={t.priceNote} defaultValue={event?.priceNote ?? ''} maxLength={200} />
        <TextField id={`${idp}-url`} name="externalUrl" label={t.url} defaultValue={event?.externalUrl ?? ''} maxLength={500} />
      </div>
      <PictureField idp={idp} value={event?.imageUrl} />
      <Checkbox id={`${idp}-free`} name="isFree" label={t.isFree} defaultChecked={event?.isFree ?? true} />
      <TextField id={`${idp}-source`} name="source" label={t.source} hint={t.sourceHint} defaultValue={event?.source ?? ''} maxLength={500} required />
      {!event ? <Checkbox id={`${idp}-pub`} name="published" label={`${t.publishNow} — ${t.publishHint}`} /> : null}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.save}
        </Button>
        {event && onDone ? (
          <Button variant="secondary" onClick={onDone}>
            {c.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function CancelEvent({ event }: { event: AdminEvent }) {
  const a = useAction();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  if (!asking) return <Button variant="secondary" onClick={() => setAsking(true)}>{t.cancel}</Button>;
  return (
    <div className="flex w-full flex-col gap-3" role="group" aria-label={t.cancel}>
      <Status a={a} />
      <TextField id={`cancel-${event.id}`} label={t.cancelReason} hint={t.cancelReasonHint} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
      {reason.trim().length >= 3 ? (
        <ConfirmAction label={t.cancelSend} question={t.cancelConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/events/${event.id}/cancel`, { body: { reason: reason.trim() } })))} />
      ) : (
        <div>
          <Button variant="secondary" disabled>
            {t.cancelSend}
          </Button>
        </div>
      )}
      <div>
        <Button variant="secondary" onClick={() => setAsking(false)}>
          {c.cancel}
        </Button>
      </div>
    </div>
  );
}

export function EventManager({ events, neighborhoods }: { events: AdminEvent[]; neighborhoods: NeighborhoodOption[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const a = useAction();
  return (
    <div className="flex flex-col gap-4">
      <Disclosure summary={t.add}>
        <EventForm neighborhoods={neighborhoods} />
      </Disclosure>
      <Status a={a} />
      {events.length ? (
        <ul className="flex flex-col gap-3">
          {events.map((ev) => {
            const state = eventState(ev);
            return (
              <li key={ev.id} className={cardClass}>
                <div className="flex items-start gap-4">
                  <Thumb url={ev.imageUrl} />
                  <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold text-on-surface">{ev.title}</h2>
                    <p className="text-sm text-on-surface">{t.line.replace('{venue}', ev.venueName).replace('{when}', formatDateTime(ev.startsAt))}</p>
                    <p className="text-sm text-on-surface-variant">{[t.categories[ev.category] ?? ev.category, ev.organizer, ev.pendingReminders ? t.reminders.replace('{count}', String(ev.pendingReminders)) : null].filter(Boolean).join(' · ')}</p>
                    {ev.cancelReason ? <p className="text-sm text-on-surface">{t.cancelledLine.replace('{reason}', ev.cancelReason)}</p> : null}
                  </div>
                  <StatusBadge tone={stateTone[state]}>{t.states[state]}</StatusBadge>
                  </div>
                </div>
                {editing === ev.id ? (
                  <EventForm event={ev} neighborhoods={neighborhoods} onDone={() => setEditing(null)} />
                ) : (
                  <div className="flex flex-wrap items-start gap-3">
                    <Button variant="secondary" onClick={() => setEditing(ev.id)}>
                      {c.edit}
                    </Button>
                    {state === 'DRAFT' ? <ConfirmAction label={t.publish} question={t.publishConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/events/${ev.id}`, { method: 'PATCH', body: { published: true } }), { message: c.saved }))} /> : null}
                    {state === 'PUBLISHED' ? <CancelEvent event={ev} /> : null}
                    {state !== 'PUBLISHED' ? <ConfirmAction label={t.delete} question={t.deleteConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/events/${ev.id}`, { method: 'DELETE' }), { message: c.deleted }))} /> : null}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState>{t.empty}</EmptyState>
      )}
    </div>
  );
}

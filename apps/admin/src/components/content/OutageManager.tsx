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
import { istanbulInstant } from '@/lib/content/faz4';
import { isPhone } from '@/lib/content/rules';
import type { AdminOutage, NeighborhoodOption } from '@/lib/content/types';
import { formatDateTime } from '@/lib/format';
import { istanbulParts } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';
import { cardClass, Disclosure, SelectField, Status, text, useAction } from './kit';

const t = tr.content.outages;
const c = tr.content.common;
const statusTone = { PLANNED: 'info', ACTIVE: 'warning', ENDED: 'neutral', RESOLVED: 'success' } as const;

function OutageForm({ outage, neighborhoods, onDone }: { outage?: AdminOutage; neighborhoods: NeighborhoodOption[]; onDone?: () => void }) {
  const a = useAction();
  const idp = outage ? `out-${outage.id}` : 'out-new';
  const start = outage ? istanbulParts(outage.startsAt) : null;
  const end = outage?.endsAt ? istanbulParts(outage.endsAt) : null;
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
        const provider = text(d, 'provider');
        const phone = text(d, 'providerPhone');
        const source = text(d, 'source');
        if (title.length < 3) return a.fail(t.problems.TITLE);
        if (description.length < 3) return a.fail(t.problems.DESCRIPTION);
        if (provider.length < 2) return a.fail(t.problems.PROVIDER);
        if (phone && !isPhone(phone)) return a.fail(t.problems.PHONE);
        const startsAt = istanbulInstant(text(d, 'startDate'), text(d, 'startTime'), 'start');
        if (!startsAt) return a.fail(t.problems.START);
        const endDate = text(d, 'endDate');
        const endsAt = endDate ? istanbulInstant(endDate, text(d, 'endTime'), 'end') : null;
        if (endDate && (!endsAt || Date.parse(endsAt) <= Date.parse(startsAt))) return a.fail(t.problems.END_ORDER);
        if (source.length < 3) return a.fail(t.problems.SOURCE);
        const body: Record<string, unknown> = {
          utility: text(d, 'utility'),
          title,
          description,
          provider,
          providerPhone: phone || null,
          neighborhoodIds: d.getAll('hoods').map(String),
          affectedArea: text(d, 'affectedArea') || null,
          startsAt,
          endsAt,
          source,
          urgent: d.get('urgent') === 'on',
        };
        if (!outage && d.get('requestPush') === 'on') body.requestPush = true;
        const ok = await a.run(() => (outage ? bff(`/bff/api/admin/outages/${outage.id}`, { method: 'PATCH', body }) : bff('/bff/api/admin/outages', { body })), { message: c.saved });
        if (ok) {
          if (!outage) form.reset();
          onDone?.();
        }
      }}
    >
      <Status a={a} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField id={`${idp}-util`} name="utility" label={t.utility} defaultValue={outage?.utility ?? 'WATER'}>
          {Object.entries(t.utilities).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </SelectField>
        <TextField id={`${idp}-provider`} name="provider" label={t.provider} hint={t.providerHint} defaultValue={outage?.provider} maxLength={100} required />
      </div>
      <TextField id={`${idp}-title`} name="title" label={t.titleField} defaultValue={outage?.title} maxLength={150} required />
      <TextArea id={`${idp}-desc`} name="description" label={t.description} rows={3} defaultValue={outage?.description} maxLength={3000} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${idp}-sd`} name="startDate" type="date" label={t.startDate} defaultValue={start?.date} />
        <TextField id={`${idp}-st`} name="startTime" type="time" label={t.startTime} defaultValue={start?.time ?? '09:00'} />
        <TextField id={`${idp}-ed`} name="endDate" type="date" label={t.endDate} hint={t.timeHint} defaultValue={end?.date} />
        <TextField id={`${idp}-et`} name="endTime" type="time" label={t.endTime} defaultValue={end?.time} />
        <TextField id={`${idp}-phone`} name="providerPhone" label={t.providerPhone} inputMode="tel" defaultValue={outage?.providerPhone ?? ''} maxLength={20} />
        <TextField id={`${idp}-area`} name="affectedArea" label={t.area} hint={t.areaHint} defaultValue={outage?.affectedArea ?? ''} maxLength={1000} />
      </div>
      <fieldset className="rounded-md border border-outline-variant p-4">
        <legend className="px-1 text-sm font-semibold text-on-surface">{t.hoods}</legend>
        <p className="mb-2 text-sm text-on-surface-variant">{t.hoodsHint}</p>
        <div className="grid gap-1 sm:grid-cols-2">
          {neighborhoods.map((n) => (
            <Checkbox key={n.id} id={`${idp}-h-${n.id}`} name="hoods" value={n.id} label={n.name} defaultChecked={outage?.neighborhoodIds.includes(n.id)} />
          ))}
        </div>
      </fieldset>
      <TextField id={`${idp}-source`} name="source" label={t.source} hint={t.sourceHint} defaultValue={outage?.source ?? ''} maxLength={500} required />
      <Checkbox id={`${idp}-urgent`} name="urgent" label={t.urgent} defaultChecked={outage?.urgent} />
      {!outage ? <Checkbox id={`${idp}-push`} name="requestPush" label={t.requestPush} /> : null}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.save}
        </Button>
        {outage && onDone ? (
          <Button variant="secondary" onClick={onDone}>
            {c.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

export function OutageManager({ outages, neighborhoods }: { outages: AdminOutage[]; neighborhoods: NeighborhoodOption[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const a = useAction();
  const post = (o: AdminOutage, sub: string, method = 'POST') => a.run(() => bff(`/bff/api/admin/outages/${o.id}/${sub}`, { method }));
  return (
    <div className="flex flex-col gap-4">
      <Disclosure summary={t.add}>
        <OutageForm neighborhoods={neighborhoods} />
      </Disclosure>
      <Status a={a} />
      {outages.length ? (
        <ul className="flex flex-col gap-3">
          {outages.map((o) => {
            const names = o.districtWide ? [t.districtWide] : o.neighborhoodIds.map((id) => neighborhoods.find((n) => n.id === id)?.name ?? id);
            const resolved = o.status === 'RESOLVED';
            return (
              <li key={o.id} className={cardClass}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold text-on-surface">{o.title}</h2>
                    <p className="text-sm text-on-surface">
                      {t.utilities[o.utility] ?? o.utility} · {o.provider} · {names.join(', ')}
                    </p>
                    <p className="text-sm text-on-surface-variant">{t.window.replace('{from}', formatDateTime(o.startsAt)).replace('{to}', o.endsAt ? formatDateTime(o.endsAt) : t.openEnded)}</p>
                    {o.affectedArea ? <p className="text-sm text-on-surface-variant">{t.where.replace('{area}', o.affectedArea)}</p> : null}
                    {o.resolvedAt ? <p className="text-sm text-on-surface">{t.resolvedAt.replace('{when}', formatDateTime(o.resolvedAt))}</p> : null}
                  </div>
                  <span className="flex flex-wrap gap-1">
                    <StatusBadge tone={statusTone[o.status]}>{t.statuses[o.status]}</StatusBadge>
                    {o.pushSentAt ? (
                      <StatusBadge tone="success">{o.pushRecipients !== null ? t.pushSent.replace('{count}', String(o.pushRecipients)) : t.pushSentNoCount}</StatusBadge>
                    ) : o.pushRequestedAt ? (
                      <StatusBadge tone="warning">{t.pushRequested}</StatusBadge>
                    ) : null}
                  </span>
                </div>
                {editing === o.id ? (
                  <OutageForm outage={o} neighborhoods={neighborhoods} onDone={() => setEditing(null)} />
                ) : (
                  <>
                    <p className="text-base whitespace-pre-line text-on-surface">{o.description}</p>
                    <div className="flex flex-wrap items-start gap-3">
                      {!resolved ? (
                        <Button variant="secondary" onClick={() => setEditing(o.id)}>
                          {t.edit}
                        </Button>
                      ) : null}
                      {!resolved ? <ConfirmAction label={t.resolve} question={t.resolveConfirm} busy={a.busy} onConfirm={async () => void (await post(o, 'resolve'))} /> : null}
                      {!resolved && !o.pushSentAt && !o.pushRequestedAt ? <ConfirmAction label={t.pushAsk} question={t.pushAskConfirm} busy={a.busy} onConfirm={async () => void (await post(o, 'push'))} /> : null}
                      {!o.pushSentAt && o.pushRequestedAt ? (
                        <Button variant="secondary" disabled={a.busy} onClick={() => void post(o, 'push', 'DELETE')}>
                          {t.pushWithdraw}
                        </Button>
                      ) : null}
                      <ConfirmAction label={t.delete} question={t.deleteConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/outages/${o.id}`, { method: 'DELETE' }), { message: c.deleted }))} />
                    </div>
                  </>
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

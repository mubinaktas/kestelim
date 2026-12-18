'use client';

import { useState } from 'react';
import { SelectField, Status, useAction } from '@/components/content/kit';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { bff } from '@/lib/bff-client';
import { formatDateTime } from '@/lib/format';
import { audiencesFor, BODY_MAX, campaignBody, categoriesFor, checkDraft, checkTarget, LINK_TYPES, reachable, targetBody, targetKey, TITLE_MAX, type Audience, type AudienceStats, type Category, type Draft } from '@/lib/notifications/campaigns';
import { istanbulToIso, todayIstanbul } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';

const t = tr.notifications;
type Option = { id: string; name: string };

/**
 * Composer (K-145): choose who, what and when; the reach must be calculated (`/preview`) for the current target
 * before the send button appears, and the confirmation repeats that number. Pushes cannot be taken back.
 */
export function Composer({ role, neighborhoods, units }: { role: string; neighborhoods: Option[]; units: Option[] }) {
  const audiences = audiencesFor(role);
  const today = todayIstanbul();
  const initial = (audience: Audience): Draft => ({ audience, category: categoriesFor(role, audience)[0]!, neighborhoodIds: [], unitId: units[0]?.id ?? '', windowFromDay: today, windowToDay: today, title: '', body: '', linkType: '', scheduledAt: null });
  const [d, setD] = useState<Draft>(() => initial(audiences[0] ?? 'ALL'));
  const [later, setLater] = useState(false);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState('');
  const [preview, setPreview] = useState<{ key: string; stats: AudienceStats } | null>(null);
  const a = useAction();
  if (!audiences.length) return <p className="text-on-surface-variant">{t.noAudience}</p>;

  const set = (patch: Partial<Draft>) => setD((prev) => ({ ...prev, ...patch }));
  const draft: Draft = { ...d, scheduledAt: later ? (istanbulToIso(date, time) ?? 'invalid') : null };
  const fresh = preview && preview.key === targetKey(draft) ? preview.stats : null;
  const reach = fresh ? reachable(fresh) : 0;

  return (
    <form noValidate aria-label={t.compose} className="flex flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField id="nc-audience" label={t.audience} value={d.audience} onChange={(e) => setD({ ...initial(e.target.value as Audience), title: d.title, body: d.body, linkType: d.linkType })}>
          {audiences.map((x) => (
            <option key={x} value={x}>
              {t.audiences[x]}
            </option>
          ))}
        </SelectField>
        <SelectField id="nc-category" label={t.category} hint={t.categoryHint} value={d.category} onChange={(e) => set({ category: e.target.value as Category })}>
          {categoriesFor(role, d.audience).map((c) => (
            <option key={c} value={c}>
              {t.categories[c]}
            </option>
          ))}
        </SelectField>
      </div>
      {d.category === 'EMERGENCY' ? (
        <Banner tone="warning">
          {t.emergencyWarning}
        </Banner>
      ) : null}
      {d.audience === 'NEIGHBORHOODS' ? (
        <fieldset className="flex flex-col gap-2 rounded-md border border-outline-variant p-4">
          <legend className="px-1 text-sm font-semibold text-on-surface">{t.hoods}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {neighborhoods.map((n) => (
              <Checkbox
                key={n.id}
                id={`nc-hood-${n.id}`}
                label={n.name}
                checked={d.neighborhoodIds.includes(n.id)}
                onChange={(e) => set({ neighborhoodIds: e.target.checked ? [...d.neighborhoodIds, n.id] : d.neighborhoodIds.filter((x) => x !== n.id) })}
              />
            ))}
          </div>
        </fieldset>
      ) : null}
      {d.audience === 'UNIT_APPOINTMENTS' ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField id="nc-unit" label={t.unit} value={d.unitId} onChange={(e) => set({ unitId: e.target.value })}>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </SelectField>
          <TextField id="nc-from" type="date" label={t.windowFrom} hint={t.windowHint} value={d.windowFromDay} onChange={(e) => set({ windowFromDay: e.target.value })} />
          <TextField id="nc-to" type="date" label={t.windowTo} value={d.windowToDay} onChange={(e) => set({ windowToDay: e.target.value })} />
        </div>
      ) : null}
      <TextField id="nc-title" label={t.titleField} hint={`${t.counter.replace('{n}', String(d.title.length)).replace('{max}', String(TITLE_MAX))}`} value={d.title} maxLength={TITLE_MAX} onChange={(e) => set({ title: e.target.value })} />
      <TextArea id="nc-body" label={t.bodyField} hint={`${t.textHint} ${t.counter.replace('{n}', String(d.body.length)).replace('{max}', String(BODY_MAX))}`} rows={3} value={d.body} maxLength={BODY_MAX} onChange={(e) => set({ body: e.target.value })} />
      <SelectField id="nc-link" label={t.link} value={d.linkType} onChange={(e) => set({ linkType: e.target.value })}>
        <option value="">{t.noLink}</option>
        {LINK_TYPES.map((l) => (
          <option key={l} value={l}>
            {t.links[l]}
          </option>
        ))}
      </SelectField>
      <fieldset className="flex flex-col gap-3 rounded-md border border-outline-variant p-4">
        <legend className="px-1 text-sm font-semibold text-on-surface">{t.when}</legend>
        <div className="flex flex-wrap gap-6">
          <label className="flex min-h-12 items-center gap-2 text-base text-on-surface">
            <input type="radio" name="nc-when" className="size-5" checked={!later} onChange={() => setLater(false)} />
            {t.now}
          </label>
          <label className="flex min-h-12 items-center gap-2 text-base text-on-surface">
            <input type="radio" name="nc-when" className="size-5" checked={later} onChange={() => setLater(true)} />
            {t.later}
          </label>
        </div>
        {later ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField id="nc-date" type="date" label={t.date} hint={t.timeHint} value={date} onChange={(e) => setDate(e.target.value)} />
            <TextField id="nc-time" type="time" label={t.time} value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        ) : null}
      </fieldset>
      <Status a={a} />
      <div className="flex flex-col gap-3" aria-live="polite">
        <div>
          <Button
            variant="secondary"
            disabled={a.busy}
            aria-busy={a.busy}
            onClick={async () => {
              const problem = checkTarget(draft, role);
              if (problem) return a.fail(t.problems[problem]);
              const key = targetKey(draft);
              await a.run<AudienceStats>(() => bff('/bff/api/admin/notifications/preview', { body: targetBody(draft) }), { after: (stats) => setPreview({ key, stats }) });
            }}
          >
            {a.busy ? t.previewing : t.preview}
          </Button>
        </div>
        {fresh ? (
          <Banner tone="info" role="status">
            {t.previewResult.replace('{reach}', String(reach)).replace('{devices}', String(fresh.devicesTargeted)).replace('{targeted}', String(fresh.usersTargeted)).replace('{optedOut}', String(fresh.usersOptedOut)).replace('{noDevice}', String(fresh.usersNoDevice))}
          </Banner>
        ) : preview ? (
          <p className="text-sm text-on-surface-variant">{t.previewStale}</p>
        ) : (
          <p className="text-sm text-on-surface-variant">{t.previewFirst}</p>
        )}
        {fresh ? (
          <div>
            <ConfirmAction
              label={later ? t.schedule : t.send}
              question={(later ? t.scheduleConfirm.replace('{when}', formatDateTime(draft.scheduledAt)) : t.sendConfirm).replace('{reach}', String(reach))}
              busy={a.busy}
              onConfirm={async () => {
                const problem = checkDraft(draft, role);
                if (problem) return a.fail(t.problems[problem]);
                const ok = await a.run(() => bff('/bff/api/admin/notifications', { body: campaignBody(draft) }), { message: later ? t.scheduled : t.sent });
                if (ok) {
                  setD(initial(d.audience));
                  setPreview(null);
                  setLater(false);
                  setTime('');
                }
              }}
            />
          </div>
        ) : null}
      </div>
    </form>
  );
}

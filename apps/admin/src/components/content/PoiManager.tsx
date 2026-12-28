'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/shell/States';
import { Button } from '@/components/ui/Button';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { bff } from '@/lib/bff-client';
import { isPicture } from '@/lib/content/pictures';
import { checkSource, dayLabel, isPhone } from '@/lib/content/rules';
import type { AdminPoi, NeighborhoodOption } from '@/lib/content/types';
import { parseCoordinate } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';
import { cardClass, Disclosure, PictureField, SelectField, SourceFields, Status, text, Thumb, useAction } from './kit';

const t = tr.content.poi;
const c = tr.content.common;

function PoiForm({ poi, neighborhoods, onDone }: { poi?: AdminPoi; neighborhoods: NeighborhoodOption[]; onDone?: () => void }) {
  const a = useAction();
  const idp = poi ? `poi-${poi.id}` : 'poi-new';
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={t.save}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const name = text(d, 'name');
        const lat = parseCoordinate(text(d, 'lat'), 90);
        const lng = parseCoordinate(text(d, 'lng'), 180);
        const phone = text(d, 'phone');
        const source = text(d, 'source');
        const sourceCheckedOn = text(d, 'sourceCheckedOn');
        if (name.length < 2) return a.fail(t.problems.NAME);
        if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) return a.fail(t.problems.COORD);
        if (phone && !isPhone(phone)) return a.fail(t.problems.PHONE);
        const src = checkSource(source, sourceCheckedOn);
        if (src) return a.fail(c.problems[src]);
        const imageUrl = text(d, 'imageUrl');
        if (imageUrl && !isPicture(imageUrl)) return a.fail(c.problems.PICTURE);
        const body = { name, imageUrl: imageUrl || null, category: text(d, 'category'), address: text(d, 'address') || null, lat, lng, phone: phone || null, openingHours: text(d, 'openingHours') || null, description: text(d, 'description') || null, neighborhoodId: text(d, 'neighborhoodId') || null, source, sourceCheckedOn };
        const ok = await a.run(() => (poi ? bff(`/bff/api/admin/poi/${poi.id}`, { method: 'PATCH', body }) : bff('/bff/api/admin/poi', { body })), { message: c.saved });
        if (ok) {
          if (!poi) form.reset();
          onDone?.();
        }
      }}
    >
      <Status a={a} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${idp}-name`} name="name" label={t.name} defaultValue={poi?.name} maxLength={150} required />
        <SelectField id={`${idp}-cat`} name="category" label={t.category} defaultValue={poi?.category ?? 'PUBLIC_BUILDING'}>
          {Object.entries(t.categories).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </SelectField>
        <TextField id={`${idp}-addr`} name="address" label={t.address} defaultValue={poi?.address ?? ''} maxLength={300} />
        <SelectField id={`${idp}-hood`} name="neighborhoodId" label={t.neighborhood} defaultValue={poi?.neighborhood?.id ?? ''}>
          <option value="">{c.none}</option>
          {neighborhoods.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </SelectField>
        <TextField id={`${idp}-lat`} name="lat" label={t.lat} hint={t.coordHint} inputMode="decimal" defaultValue={poi?.lat ?? ''} required />
        <TextField id={`${idp}-lng`} name="lng" label={t.lng} inputMode="decimal" defaultValue={poi?.lng ?? ''} required />
        <TextField id={`${idp}-phone`} name="phone" label={t.phone} inputMode="tel" defaultValue={poi?.phone ?? ''} maxLength={20} />
        <TextField id={`${idp}-hours`} name="openingHours" label={t.hours} defaultValue={poi?.openingHours ?? ''} maxLength={200} />
      </div>
      <TextArea id={`${idp}-desc`} name="description" label={t.description} rows={2} defaultValue={poi?.description ?? ''} maxLength={3000} />
      <PictureField idp={idp} value={poi?.imageUrl} />
      <SourceFields idp={idp} source={poi?.source} checkedAt={poi?.sourceCheckedOn} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.save}
        </Button>
        {poi && onDone ? (
          <Button variant="secondary" onClick={onDone}>
            {c.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

export function PoiManager({ items, neighborhoods }: { items: AdminPoi[]; neighborhoods: NeighborhoodOption[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const a = useAction();
  return (
    <div className="flex flex-col gap-4">
      <Disclosure summary={t.add}>
        <PoiForm neighborhoods={neighborhoods} />
      </Disclosure>
      <Status a={a} />
      {items.length ? (
        <ul className="flex flex-col gap-3">
          {items.map((p) => (
            <li key={p.id} className={cardClass}>
              <div className="flex items-start gap-4">
                <Thumb url={p.imageUrl} />
                <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-on-surface">{p.name}</h2>
                  <p className="text-sm text-on-surface">{[t.categories[p.category] ?? p.category, p.address, p.phone].filter(Boolean).join(' · ')}</p>
                  {p.description ? <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-on-surface">{p.description}</p> : null}
                  <p className="text-sm text-on-surface-variant">
                    {c.checkedLine.replace('{source}', p.source).replace('{date}', dayLabel(p.sourceCheckedOn))} · {p.lat.toFixed(5)}, {p.lng.toFixed(5)}
                  </p>
                </div>
                <StatusBadge tone={p.active ? 'success' : 'warning'}>{p.active ? t.visible : t.hidden}</StatusBadge>
                </div>
              </div>
              {editing === p.id ? (
                <PoiForm poi={p} neighborhoods={neighborhoods} onDone={() => setEditing(null)} />
              ) : (
                <div className="flex flex-wrap items-start gap-3">
                  <Button variant="secondary" onClick={() => setEditing(p.id)}>
                    {c.edit}
                  </Button>
                  {p.active ? (
                    <ConfirmAction label={t.hide} question={t.hideConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/poi/${p.id}`, { method: 'PATCH', body: { active: false } })))} />
                  ) : (
                    <Button variant="secondary" disabled={a.busy} onClick={() => void a.run(() => bff(`/bff/api/admin/poi/${p.id}`, { method: 'PATCH', body: { active: true } }))}>
                      {t.unhide}
                    </Button>
                  )}
                  <ConfirmAction label={t.delete} question={t.deleteConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/poi/${p.id}`, { method: 'DELETE' }), { message: c.deleted }))} />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>{t.empty}</EmptyState>
      )}
    </div>
  );
}

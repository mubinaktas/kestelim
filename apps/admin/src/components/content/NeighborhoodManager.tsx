'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/shell/States';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { bff } from '@/lib/bff-client';
import { isPicture } from '@/lib/content/pictures';
import { checkSource, dayLabel, isPhone } from '@/lib/content/rules';
import type { AdminNeighborhood } from '@/lib/content/types';
import { tr } from '@/messages/tr';
import { cardClass, CoordFields, Disclosure, PictureField, readCoords, SourceFields, Status, text, Thumb, useAction } from './kit';

const t = tr.content.neighborhoods;
const c = tr.content.common;

function NeighborhoodForm({ hood, onDone }: { hood?: AdminNeighborhood; onDone?: () => void }) {
  const a = useAction();
  const idp = hood ? `nh-${hood.id}` : 'nh-new';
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
        const phone = text(d, 'muhtarPhone');
        const coords = readCoords(d);
        const source = text(d, 'source');
        const sourceCheckedOn = text(d, 'sourceCheckedOn');
        if (name.length < 2) return a.fail(c.problems.NAME_REQUIRED);
        if (phone && !isPhone(phone)) return a.fail(c.problems.NUMBER_INVALID);
        if (!coords) return a.fail(c.problems.COORD_INVALID);
        const src = checkSource(source, sourceCheckedOn);
        if (src) return a.fail(c.problems[src]);
        const muhtarPhotoUrl = text(d, 'muhtarPhotoUrl');
        if (muhtarPhotoUrl && !isPicture(muhtarPhotoUrl)) return a.fail(c.problems.PICTURE);
        const body = { name, muhtarPhotoUrl: muhtarPhotoUrl || null, muhtarName: text(d, 'muhtarName') || null, muhtarPhone: phone || null, muhtarAddress: text(d, 'muhtarAddress') || null, ...coords, source, sourceCheckedOn };
        const ok = await a.run(() => (hood ? bff(`/bff/api/admin/neighborhoods/${hood.id}`, { method: 'PATCH', body }) : bff('/bff/api/admin/neighborhoods', { body })), { message: c.saved });
        if (ok) {
          if (!hood) form.reset();
          onDone?.();
        }
      }}
    >
      <Status a={a} />
      <TextField id={`${idp}-name`} name="name" label={t.name} defaultValue={hood?.name} maxLength={80} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${idp}-mn`} name="muhtarName" label={t.muhtarName} defaultValue={hood?.muhtarName ?? ''} maxLength={120} />
        <TextField id={`${idp}-mp`} name="muhtarPhone" label={t.muhtarPhone} defaultValue={hood?.muhtarPhone ?? ''} inputMode="tel" maxLength={20} />
      </div>
      <TextField id={`${idp}-ma`} name="muhtarAddress" label={t.muhtarAddress} defaultValue={hood?.muhtarAddress ?? ''} maxLength={300} />
      <PictureField idp={idp} name="muhtarPhotoUrl" label={t.muhtarPhoto} value={hood?.muhtarPhotoUrl} />
      <CoordFields idp={idp} lat={hood?.lat} lng={hood?.lng} />
      <SourceFields idp={idp} source={hood?.source} checkedAt={hood?.sourceCheckedAt} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.save}
        </Button>
        {hood && onDone ? (
          <Button variant="secondary" onClick={onDone}>
            {c.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

export function NeighborhoodManager({ neighborhoods }: { neighborhoods: AdminNeighborhood[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <Disclosure summary={t.add}>
        <NeighborhoodForm />
      </Disclosure>
      {neighborhoods.length ? (
        <ul className="flex flex-col gap-3">
          {neighborhoods.map((n) => (
            <li key={n.id} className={cardClass}>
              <div className="flex items-start gap-4">
                <Thumb url={n.muhtarPhotoUrl} portrait />
                <div className="min-w-0">
                <h2 className="text-lg font-semibold text-on-surface">{n.name}</h2>
                <p className="text-base text-on-surface">{n.muhtarName || n.muhtarPhone || n.muhtarAddress ? [n.muhtarName, n.muhtarPhone, n.muhtarAddress].filter(Boolean).join(' · ') : t.noMuhtar}</p>
                <p className="text-sm text-on-surface-variant">{n.source ? c.checkedLine.replace('{source}', n.source).replace('{date}', dayLabel(n.sourceCheckedAt?.slice(0, 10))) : c.noSource}</p>
                </div>
              </div>
              {editing === n.id ? (
                <NeighborhoodForm hood={n} onDone={() => setEditing(null)} />
              ) : (
                <div>
                  <Button variant="secondary" onClick={() => setEditing(n.id)}>
                    {c.edit}
                  </Button>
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

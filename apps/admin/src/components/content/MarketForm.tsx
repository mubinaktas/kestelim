'use client';

import { Button } from '@/components/ui/Button';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { bff } from '@/lib/bff-client';
import { checkSource } from '@/lib/content/rules';
import type { AdminMarket, NeighborhoodOption } from '@/lib/content/types';
import { tr } from '@/messages/tr';
import { CoordFields, readCoords, SelectField, SourceFields, Status, text, useAction } from './kit';

const t = tr.content.markets;
const c = tr.content.common;

/** Create a market place or edit its details (`POST/PATCH /admin/markets`); needs a source and a check day (K-080). */
export function MarketForm({ market, neighborhoods, onDone }: { market?: AdminMarket; neighborhoods: NeighborhoodOption[]; onDone?: () => void }) {
  const a = useAction();
  const idp = market ? `mk-${market.id}` : 'mk-new';
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={market ? t.save : t.add}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const name = text(d, 'name');
        const address = text(d, 'address');
        const coords = readCoords(d);
        const source = text(d, 'source');
        const sourceCheckedOn = text(d, 'sourceCheckedOn');
        if (name.length < 2 || address.length < 5) return a.fail(c.problems.NAME_REQUIRED);
        if (!coords) return a.fail(c.problems.COORD_INVALID);
        const src = checkSource(source, sourceCheckedOn);
        if (src) return a.fail(c.problems[src]);
        const body = {
          name,
          address,
          neighborhoodId: text(d, 'neighborhoodId') || null,
          description: text(d, 'description') || null,
          transportInfo: text(d, 'transportInfo') || null,
          ...coords,
          source,
          sourceCheckedOn,
        };
        const ok = await a.run(() => (market ? bff(`/bff/api/admin/markets/${market.id}`, { method: 'PATCH', body }) : bff('/bff/api/admin/markets', { body })), { message: c.saved });
        if (ok) {
          if (!market) form.reset();
          onDone?.();
        }
      }}
    >
      <Status a={a} />
      <TextField id={`${idp}-name`} name="name" label={t.name} defaultValue={market?.name} required maxLength={120} />
      <SelectField id={`${idp}-hood`} name="neighborhoodId" label={t.neighborhood} defaultValue={market?.neighborhoodId ?? ''}>
        <option value="">{c.none}</option>
        {neighborhoods.map((n) => (
          <option key={n.id} value={n.id}>
            {n.name}
          </option>
        ))}
      </SelectField>
      <TextField id={`${idp}-address`} name="address" label={t.address} defaultValue={market?.address} required maxLength={300} />
      <TextArea id={`${idp}-desc`} name="description" label={t.description} rows={2} defaultValue={market?.description ?? ''} maxLength={1000} />
      <TextField id={`${idp}-transport`} name="transportInfo" label={t.transport} defaultValue={market?.transportInfo ?? ''} maxLength={500} />
      <CoordFields idp={idp} lat={market?.lat} lng={market?.lng} />
      <SourceFields idp={idp} source={market?.source} checkedAt={market?.sourceCheckedAt} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.save}
        </Button>
        {market && onDone ? (
          <Button variant="secondary" onClick={onDone}>
            {c.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

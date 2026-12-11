'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { parseCoordinate, parsePhones } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';
import type { AdminPharmacy } from './types';

const t = tr.pharmacy;

/** Add a pharmacy missing from the source, or edit a manually added one (source ones are read-only, K-050). */
export function PharmacyForm({ pharmacy, onDone }: { pharmacy?: AdminPharmacy; onDone?: () => void }) {
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const idp = pharmacy ? `ph-${pharmacy.id}` : 'ph-new';

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const name = String(d.get('name') ?? '').trim();
        const address = String(d.get('address') ?? '').trim();
        const addressNote = String(d.get('addressNote') ?? '').trim() || null;
        const phones = parsePhones(String(d.get('phones') ?? ''));
        const lat = parseCoordinate(String(d.get('lat') ?? ''), 90);
        const lng = parseCoordinate(String(d.get('lng') ?? ''), 180);
        setError(null);
        if (!name || !address) return setProblem(t.nameRequired);
        if (!phones.length) return setProblem(t.phonesRequired);
        if (Number.isNaN(lat) || Number.isNaN(lng)) return setProblem(t.coordInvalid);
        setProblem(null);
        setBusy(true);
        const body = { name, address, addressNote, phones, lat, lng };
        const res = pharmacy
          ? await bff(`/bff/api/admin/pharmacies/${pharmacy.id}`, { method: 'PATCH', body })
          : await bff('/bff/api/admin/pharmacies', { body });
        setBusy(false);
        if (!res.ok) return setError(res.error);
        if (!pharmacy) form.reset();
        onDone?.();
        router.refresh();
      }}
    >
      {problem ? (
        <Banner tone="error" role="alert">
          {problem}
        </Banner>
      ) : null}
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      <TextField id={`${idp}-name`} name="name" label={t.name} defaultValue={pharmacy?.name} required maxLength={120} />
      <TextField id={`${idp}-address`} name="address" label={t.address} defaultValue={pharmacy?.address} required maxLength={300} />
      <TextField id={`${idp}-note`} name="addressNote" label={t.addressNote} hint={t.addressNoteHint} defaultValue={pharmacy?.addressNote ?? ''} maxLength={200} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idp}-phones`} className="text-sm font-semibold text-on-surface">
          {t.phones}
        </label>
        <textarea
          id={`${idp}-phones`}
          name="phones"
          rows={2}
          aria-describedby={`${idp}-phones-hint`}
          defaultValue={pharmacy?.phones.join('\n')}
          className="rounded-sm border border-outline bg-surface-lowest px-4 py-3 text-base text-on-surface"
        />
        <p id={`${idp}-phones-hint`} className="text-sm text-on-surface-variant">
          {t.phonesHint}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${idp}-lat`} name="lat" label={t.lat} hint={t.coordHint} inputMode="decimal" defaultValue={pharmacy?.lat ?? ''} />
        <TextField id={`${idp}-lng`} name="lng" label={t.lng} inputMode="decimal" defaultValue={pharmacy?.lng ?? ''} />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={busy} aria-busy={busy}>
          {t.savePharmacy}
        </Button>
        {pharmacy && onDone ? (
          <Button variant="secondary" onClick={onDone}>
            {t.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

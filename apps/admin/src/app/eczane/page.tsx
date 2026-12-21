'use client';

import { useEffect, useState } from 'react';
import { PageHero, SiteShell } from '@/components/SiteShell';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { tr } from '@/messages/tr';

type Ph = { id: string; name: string; address: string; addressNote: string | null; phones: string[]; lat: number | null; lng: number | null; endsAt: string };
type Duty = { source: { name: string; url: string }; dataUpdatedAt: string | null; stale: boolean; pharmacies: Ph[] };
const fmt = (iso: string) => new Date(iso).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Istanbul' });

function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    setError(false);
    api<T>(path).then(setData).catch(() => setError(true));
  }, [path, n]);
  return { data, error, retry: () => setN((v) => v + 1) };
}

function State({ error, retry, loading }: { error: boolean; retry: () => void; loading: boolean }) {
  const c = tr.citizen;
  if (error) return (<div className="flex flex-col items-start gap-3"><Banner tone="error">{c.loadError}</Banner><Button variant="secondary" onClick={retry}>{c.retry}</Button></div>);
  return loading ? <p>{c.loading}</p> : null;
}

export default function PharmacyPage() {
  const c = tr.citizen.pharmacy;
  const { data, error, retry } = useApi<Duty>('/pharmacies/duty');
  return (
    <SiteShell>
      <PageHero title={c.title} />
      <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8">
        <State error={error} retry={retry} loading={!data} />
        {data ? (
          <>
            {data.stale ? <Banner tone="warning">{c.stale}</Banner> : null}
            <p className="text-sm text-on-surface-variant">
              {c.updated}: {data.dataUpdatedAt ? fmt(data.dataUpdatedAt) : c.never} · {c.source}: {data.source.name}
            </p>
            {data.pharmacies.length === 0 ? <p>{c.empty}</p> : null}
            {data.pharmacies.map((p) => (
              <article key={p.id} className="rounded-md border border-outline-variant bg-surface-low p-5">
                <h2 className="text-xl font-bold">{p.name}</h2>
                <p>{p.address}</p>
                {p.addressNote ? <p className="text-on-surface-variant">{p.addressNote}</p> : null}
                <p className="text-sm text-on-surface-variant">{c.until}: {fmt(p.endsAt)}</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  {p.phones.map((ph) => (
                    <a key={ph} href={`tel:${ph.replace(/[^0-9+]/g, '')}`} className="flex min-h-12 items-center rounded-sm bg-primary px-5 font-semibold text-on-primary">{c.call}: {ph}</a>
                  ))}
                  {p.lat !== null && p.lng !== null ? (
                    <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`} className="flex min-h-12 items-center rounded-sm border border-primary px-5 font-semibold text-primary" target="_blank" rel="noreferrer">{c.directions}</a>
                  ) : null}
                </div>
              </article>
            ))}
          </>
        ) : null}
      </main>
    </SiteShell>
  );
}

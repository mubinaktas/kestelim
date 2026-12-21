'use client';

import { useEffect, useState } from 'react';
import { PageHero, SiteShell } from '@/components/SiteShell';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { tr } from '@/messages/tr';

type Occ = { market: { id: string; name: string; neighborhoodName: string | null }; date: string; status: string; opensAtLocal: string | null; closesAtLocal: string | null; address: string; note: string | null };
type Today = { configured: boolean; markets: (Occ & { openNow: boolean })[] };
type Schedule = { configured: boolean; days: { date: string; weekday: number; markets: Occ[] }[] };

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

function Row({ o }: { o: Occ }) {
  const c = tr.citizen.market;
  const cancelled = o.status === 'CANCELLED';
  return (
    <div className="rounded-md border border-outline-variant bg-surface-low p-4">
      <p className="font-bold">{o.market.name}{o.market.neighborhoodName ? ` · ${o.market.neighborhoodName}` : ''}</p>
      <p className={cancelled ? 'font-semibold text-error' : 'font-semibold text-primary'}>{c.statuses[o.status] ?? o.status}</p>
      {!cancelled && o.opensAtLocal ? <p>{c.hours}: {o.opensAtLocal} – {o.closesAtLocal}</p> : null}
      <p>{c.address}: {o.address}</p>
      {o.note ? <p className="text-on-surface-variant">{o.note}</p> : null}
    </div>
  );
}

export default function MarketPage() {
  const c = tr.citizen.market;
  const today = useApi<Today>('/markets/today');
  const week = useApi<Schedule>('/markets/schedule');
  return (
    <SiteShell>
      <PageHero title={c.title} />
      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8">
        <section className="flex flex-col gap-3">
          <h2 className="text-2xl font-bold">{c.todayTitle}</h2>
          <State error={today.error} retry={today.retry} loading={!today.data} />
          {today.data && !today.data.configured ? <Banner tone="warning">{c.notConfigured}</Banner> : null}
          {today.data?.configured && today.data.markets.length === 0 ? <p>{c.noneToday}</p> : null}
          {today.data?.markets.map((m) => <Row key={m.market.id} o={m} />)}
        </section>
        {week.data?.configured ? (
          <section className="flex flex-col gap-3">
            <h2 className="text-2xl font-bold">{c.weekTitle}</h2>
            {week.data.days.map((d) => (
              <div key={d.date} className="flex flex-col gap-2">
                <h3 className="font-bold text-primary">{c.weekdays[d.weekday]} · {d.date.split('-').reverse().join('.')}</h3>
                {d.markets.length === 0 ? <p className="text-on-surface-variant">—</p> : d.markets.map((m) => <Row key={m.market.id} o={m} />)}
              </div>
            ))}
          </section>
        ) : null}
      </main>
    </SiteShell>
  );
}

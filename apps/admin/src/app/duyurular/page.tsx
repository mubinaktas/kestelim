'use client';

import { useEffect, useState } from 'react';
import { PageHero, SiteShell } from '@/components/SiteShell';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { tr } from '@/messages/tr';

type Item = { id: string; title: string; body: string; type: string; publishStartAt: string; active: boolean };
type Page = { items: Item[] };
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

export default function AnnouncementsPage() {
  const c = tr.citizen.announcements;
  const { data, error, retry } = useApi<Page>('/announcements?limit=50');
  return (
    <SiteShell>
      <PageHero title={c.title} />
      <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8">
        <State error={error} retry={retry} loading={!data} />
        {data && data.items.length === 0 ? <p>{c.empty}</p> : null}
        {data?.items.map((a) => (
          <article key={a.id} className="rounded-md border border-outline-variant bg-surface-low p-5">
            <p className="text-sm font-semibold text-primary">{c.types[a.type] ?? a.type} · {c.published}: {fmt(a.publishStartAt)}</p>
            <h2 className="mt-1 text-xl font-bold">{a.title}</h2>
            <p className="mt-2 whitespace-pre-line">{a.body}</p>
          </article>
        ))}
      </main>
    </SiteShell>
  );
}

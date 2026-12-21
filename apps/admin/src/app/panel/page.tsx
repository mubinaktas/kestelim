'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { ApiRequestError } from '@/lib/api';
import { STATUSES, type Status } from '@/lib/complaints';
import { authedApi } from '@/lib/session';
import { tr } from '@/messages/tr';

type Count = { id: string | null; name: string | null; count: number };
type Summary = {
  total: number;
  byStatus: Record<Status, number>;
  byCategory: Count[];
  byNeighborhood: Count[];
  resolved: number;
  resolutionHours: { average: number | null; median: number | null };
  slaMetRate: number | null;
  openOverdue: number;
  satisfaction: { count: number; average: number | null };
};

function Card({ label, value, tone = '' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-outline-variant bg-surface-lowest p-5">
      <p className="text-sm text-on-surface-variant">{label}</p>
      <p className={`mt-1 text-3xl font-semibold ${tone || 'text-on-surface'}`}>{value}</p>
    </div>
  );
}

function Bars({ title, rows }: { title: string; rows: Count[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className="rounded-lg border border-outline-variant bg-surface-lowest p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      {rows.length === 0 ? <p className="mt-3 text-sm text-on-surface-variant">{tr.dashboard.noData}</p> : null}
      <ul className="mt-3 flex flex-col gap-2">
        {rows.slice(0, 6).map((r) => (
          <li key={r.id ?? 'none'} className="text-sm">
            <div className="flex justify-between gap-2">
              <span>{r.name ?? tr.dashboard.unknown}</span>
              <span className="font-semibold">{r.count}</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-surface-container" aria-hidden="true">
              <div className="h-2 rounded-full bg-primary" style={{ width: `${(r.count / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function PanelHome() {
  const t = tr.dashboard;
  const [s, setS] = useState<Summary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    authedApi<Summary>('/admin/complaint-reports/summary')
      .then(setS)
      .catch((e: unknown) => setError(e instanceof ApiRequestError && e.message ? e.message : t.loadError));
  }, [t.loadError]);

  const open = s ? s.byStatus.RECEIVED + s.byStatus.TRIAGED + s.byStatus.ASSIGNED + s.byStatus.IN_PROGRESS + s.byStatus.REOPENED : 0;
  const pct = (n: number | null) => (n === null ? '—' : `%${Math.round(n * 100)}`);

  return (
    <main className="p-4 md:p-8">
      <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
      <p className="mt-1 text-on-surface-variant">{t.range}</p>
      {error ? <div className="mt-4"><Banner tone="error" role="alert">{error}</Banner></div> : null}
      {s ? (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card label={t.total} value={String(s.total)} />
            <Card label={t.open} value={String(open)} />
            <Card label={t.overdue} value={String(s.openOverdue)} tone={s.openOverdue > 0 ? 'text-error' : ''} />
            <Card label={t.resolved} value={String(s.resolved)} />
            <Card label={t.avgHours} value={s.resolutionHours.average === null ? '—' : `${s.resolutionHours.average} sa`} />
            <Card label={t.slaMet} value={pct(s.slaMetRate)} />
            <Card label={t.satisfaction} value={s.satisfaction.average === null ? '—' : `${s.satisfaction.average} / 5`} />
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {STATUSES.filter((k) => s.byStatus[k] > 0).map((k) => (
              <span key={k} className="rounded-full bg-surface-container px-3 py-1 text-sm">
                {tr.complaints.status[k]}: <b>{s.byStatus[k]}</b>
              </span>
            ))}
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Bars title={t.byCategory} rows={s.byCategory} />
            <Bars title={t.byNeighborhood} rows={s.byNeighborhood} />
          </div>
        </>
      ) : error ? null : (
        <p className="mt-6 text-on-surface-variant">{tr.panel.loading}</p>
      )}
      <Link href="/panel/complaints" className="mt-8 inline-flex min-h-12 items-center rounded-sm bg-primary px-5 font-semibold text-on-primary">
        {tr.panel.navComplaints}
      </Link>
    </main>
  );
}

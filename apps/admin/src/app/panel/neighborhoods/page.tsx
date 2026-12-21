'use client';

import { useEffect, useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { api } from '@/lib/api';
import { tr } from '@/messages/tr';

type Row = { id: string; name: string; muhtar: { name: string | null; phone: string | null } | null };

export default function NeighborhoodsPage() {
  const t = tr.directory;
  const [rows, setRows] = useState<Row[] | null>(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    api<Row[]>('/neighborhoods').then(setRows).catch((e: Error) => setError(e.message));
  }, []);
  const shown = (rows ?? []).filter((r) => `${r.name} ${r.muhtar?.name ?? ''}`.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')));
  return (
    <main className="flex flex-col gap-4 p-4 md:p-8">
      <h1 className="text-3xl font-bold">{t.neighTitle}</h1>
      <p className="text-on-surface-variant">{t.neighLead}</p>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t.search}
        aria-label={t.search}
        className="min-h-12 max-w-sm rounded-sm border border-outline bg-surface px-4"
      />
      {error ? <Banner tone="error">{error}</Banner> : null}
      {!rows && !error ? <p>{t.loading}</p> : null}
      {rows ? (
        <div className="overflow-x-auto rounded-md border border-outline-variant">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="border-b border-outline-variant bg-surface-low"><tr><th className="p-3">{t.neighName}</th><th className="p-3">{t.muhtar}</th><th className="p-3">{t.phone}</th></tr></thead>
            <tbody>
              {shown.map((n) => (
                <tr key={n.id} className="border-b border-outline-variant last:border-0">
                  <td className="p-3 font-semibold">{n.name}</td>
                  <td className="p-3">{n.muhtar?.name ?? '—'}</td>
                  <td className="p-3">{n.muhtar?.phone ? <a className="text-primary underline" href={`tel:${n.muhtar.phone.replace(/[^0-9+]/g, '')}`}>{n.muhtar.phone}</a> : '—'}</td>
                </tr>
              ))}
              {shown.length === 0 ? <tr><td className="p-3" colSpan={3}>{t.empty}</td></tr> : null}
            </tbody>
          </table>
        </div>
      ) : null}
    </main>
  );
}

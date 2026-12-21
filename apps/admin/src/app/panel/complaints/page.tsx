'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { ApiRequestError } from '@/lib/api';
import { fmtDate, STATUSES, type Inbox } from '@/lib/complaints';
import { authedApi } from '@/lib/session';
import { tr } from '@/messages/tr';

export default function ComplaintInboxPage() {
  const t = tr.complaints;
  const [status, setStatus] = useState('');
  const [moderation, setModeration] = useState<'VISIBLE' | 'FLAGGED'>('VISIBLE');
  const [breached, setBreached] = useState(false);
  const [q, setQ] = useState('');
  const [applied, setApplied] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Inbox | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams({ moderation, page: String(page), pageSize: '25' });
    if (status) params.set('status', status);
    if (breached) params.set('slaBreached', 'true');
    if (applied) params.set('q', applied);
    let cancelled = false;
    setError('');
    authedApi<Inbox>(`/admin/complaints?${params}`)
      .then((d) => !cancelled && setData(d))
      .catch((e: unknown) => {
        if (cancelled) return;
        setData(null);
        setError(e instanceof ApiRequestError && e.message ? e.message : t.loadError);
      });
    return () => {
      cancelled = true;
    };
  }, [status, moderation, breached, applied, page, t.loadError]);

  const search = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setApplied(q.trim());
  };
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const select = 'min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';

  return (
    <main className="p-4 md:p-8">
      <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>

      <div className="mt-4 flex gap-2" role="tablist" aria-label={t.queueLabel}>
        {(['VISIBLE', 'FLAGGED'] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={moderation === m}
            onClick={() => {
              setModeration(m);
              setPage(1);
            }}
            className={`min-h-12 rounded-sm px-4 font-semibold ${moderation === m ? 'bg-primary text-on-primary' : 'border border-outline text-on-surface'}`}
          >
            {m === 'VISIBLE' ? t.tabInbox : t.tabModeration}
          </button>
        ))}
      </div>

      <form onSubmit={search} className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <TextField id="q" label={t.search} placeholder={t.searchPlaceholder} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="status" className="text-sm font-semibold">{t.statusFilter}</label>
          <select id="status" className={select} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">{t.allStatuses}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{t.status[s]}</option>
            ))}
          </select>
        </div>
        <label className="flex min-h-12 items-center gap-2 font-semibold">
          <input type="checkbox" className="size-5" checked={breached} onChange={(e) => { setBreached(e.target.checked); setPage(1); }} />
          {t.slaOnly}
        </label>
        <Button type="submit">{t.searchButton}</Button>
      </form>

      {error ? (
        <div className="mt-6">
          <Banner tone="error" role="alert">{error}</Banner>
        </div>
      ) : null}

      {data ? (
        data.items.length === 0 ? (
          <p className="mt-8 text-on-surface-variant">{t.empty}</p>
        ) : (
          <>
            <p className="mt-6 text-sm text-on-surface-variant">{t.total(data.total)}</p>
            <div className="mt-2 overflow-x-auto rounded-md border border-outline-variant">
              <table className="w-full min-w-[56rem] text-left text-sm">
                <thead className="bg-surface-low text-on-surface-variant">
                  <tr>
                    {t.columns.map((c) => (
                      <th key={c} scope="col" className="px-4 py-3 font-semibold">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((c) => (
                    <tr key={c.id} className="border-t border-outline-variant align-top">
                      <td className="px-4 py-3 font-mono">
                        <Link className="font-semibold text-primary underline" href={`/panel/complaints/${c.id}`}>{c.trackingNo}</Link>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{c.title}</p>
                        <p className="text-on-surface-variant">{c.categoryName}</p>
                      </td>
                      <td className="px-4 py-3">{t.status[c.status]}</td>
                      <td className="px-4 py-3">{t.priority[c.priority]}</td>
                      <td className="px-4 py-3">{c.unitName ?? '—'}</td>
                      <td className="px-4 py-3">
                        {fmtDate(c.slaDueAt)}
                        {c.slaBreached ? <p className="font-semibold text-error">{t.slaBreached}</p> : null}
                      </td>
                      <td className="px-4 py-3">{fmtDate(c.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t.prev}</Button>
              <span className="text-sm">{t.pageOf(page, pages)}</span>
              <Button variant="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>{t.next}</Button>
            </div>
          </>
        )
      ) : error ? null : (
        <p className="mt-8 text-on-surface-variant">{tr.panel.loading}</p>
      )}
    </main>
  );
}

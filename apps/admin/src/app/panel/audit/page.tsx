'use client';

import { useEffect, useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { ApiRequestError } from '@/lib/api';
import { fmtDate } from '@/lib/complaints';
import { authedApi } from '@/lib/session';
import { tr } from '@/messages/tr';

type Log = { id: string; action: string; entity: string; createdAt: string; ip: string | null };
type Page = { items: Log[]; nextBefore: string | null };

export default function AuditPage() {
  const t = tr.directory;
  const [rows, setRows] = useState<Log[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');

  async function load(before?: string) {
    try {
      const r = await authedApi<Page>(`/admin/audit-logs?limit=50${before ? `&before=${before}` : ''}`);
      setRows((prev) => (before ? [...prev, ...r.items] : r.items));
      setNext(r.nextBefore);
      setLoaded(true);
    } catch (e) {
      setError(e instanceof ApiRequestError && e.status === 403 ? t.forbidden : String((e as Error).message));
    }
  }
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="flex flex-col gap-4 p-4 md:p-8">
      <h1 className="text-3xl font-bold">{t.auditTitle}</h1>
      <p className="text-on-surface-variant">{t.auditLead}</p>
      {error ? <Banner tone="error">{error}</Banner> : null}
      {!loaded && !error ? <p>{t.loading}</p> : null}
      {loaded ? (
        <div className="overflow-x-auto rounded-md border border-outline-variant">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="border-b border-outline-variant bg-surface-low"><tr><th className="p-3">{t.auditWhen}</th><th className="p-3">{t.auditAction}</th><th className="p-3">{t.auditEntity}</th><th className="p-3">{t.auditIp}</th></tr></thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l.id} className="border-b border-outline-variant last:border-0">
                  <td className="p-3 whitespace-nowrap">{fmtDate(l.createdAt)}</td>
                  <td className="p-3 font-semibold">{l.action}</td>
                  <td className="p-3">{l.entity}</td>
                  <td className="p-3">{l.ip ?? '—'}</td>
                </tr>
              ))}
              {rows.length === 0 ? <tr><td className="p-3" colSpan={4}>{t.empty}</td></tr> : null}
            </tbody>
          </table>
        </div>
      ) : null}
      {next ? <div><Button variant="secondary" onClick={() => void load(next)}>{t.more}</Button></div> : null}
    </main>
  );
}

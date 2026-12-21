'use client';

import { useEffect, useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { ApiRequestError } from '@/lib/api';
import type { StaffMember } from '@/lib/complaints';
import { authedApi } from '@/lib/session';
import { tr } from '@/messages/tr';

export default function StaffPage() {
  const t = tr.directory;
  const [rows, setRows] = useState<StaffMember[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    authedApi<StaffMember[] | { items: StaffMember[] }>('/admin/staff')
      .then((r) => setRows(Array.isArray(r) ? r : r.items))
      .catch((e: unknown) => setError(e instanceof ApiRequestError && e.status === 403 ? t.forbidden : String((e as Error).message)));
  }, [t.forbidden]);
  return (
    <main className="flex flex-col gap-4 p-4 md:p-8">
      <h1 className="text-3xl font-bold">{t.staffTitle}</h1>
      <p className="text-on-surface-variant">{t.staffLead}</p>
      {error ? <Banner tone="error">{error}</Banner> : null}
      {!rows && !error ? <p>{t.loading}</p> : null}
      {rows ? (
        <div className="overflow-x-auto rounded-md border border-outline-variant">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="border-b border-outline-variant bg-surface-low"><tr><th className="p-3">{t.staffName}</th><th className="p-3">{t.staffEmail}</th><th className="p-3">{t.staffRole}</th><th className="p-3">{t.staffStatus}</th></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="border-b border-outline-variant last:border-0">
                  <td className="p-3 font-semibold">{s.fullName ?? '—'}</td>
                  <td className="p-3">{s.email ?? '—'}</td>
                  <td className="p-3">{s.role}</td>
                  <td className="p-3">{s.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </main>
  );
}

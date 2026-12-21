'use client';

import { useEffect, useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { authedApi } from '@/lib/session';
import { tr } from '@/messages/tr';

type UnitRow = { id: string; name: string; _count?: { services: number; staff: number } };

export default function UnitsPage() {
  const t = tr.directory;
  const [rows, setRows] = useState<UnitRow[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    authedApi<UnitRow[]>('/admin/units').then(setRows).catch((e: Error) => setError(e.message));
  }, []);
  return (
    <main className="flex flex-col gap-4 p-4 md:p-8">
      <h1 className="text-3xl font-bold">{t.unitsTitle}</h1>
      <p className="text-on-surface-variant">{t.unitsLead}</p>
      {error ? <Banner tone="error">{error}</Banner> : null}
      {!rows && !error ? <p>{t.loading}</p> : null}
      {rows ? (
        <div className="overflow-x-auto rounded-md border border-outline-variant">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="border-b border-outline-variant bg-surface-low"><tr><th className="p-3">{t.unitName}</th><th className="p-3">{t.unitServices}</th><th className="p-3">{t.unitStaff}</th></tr></thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} className="border-b border-outline-variant last:border-0">
                  <td className="p-3 font-semibold">{u.name}</td>
                  <td className="p-3">{u._count?.services ?? 0}</td>
                  <td className="p-3">{u._count?.staff ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </main>
  );
}

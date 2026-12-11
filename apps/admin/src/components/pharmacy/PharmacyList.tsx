'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { EmptyState } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { tr } from '@/messages/tr';
import { PharmacyForm } from './PharmacyForm';
import type { AdminPharmacy } from './types';

const t = tr.pharmacy;

export function PharmacyList({ pharmacies }: { pharmacies: AdminPharmacy[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const setActive = async (p: AdminPharmacy, active: boolean) => {
    setError(null);
    const res = await bff(`/bff/api/admin/pharmacies/${p.id}`, { method: 'PATCH', body: { active } });
    if (!res.ok) return setError(res.error);
    router.refresh();
  };
  if (!pharmacies.length) return <EmptyState>{t.noPharmacies}</EmptyState>;
  return (
    <div className="flex flex-col gap-3">
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      <ul className="flex flex-col gap-3">
        {pharmacies.map((p) => (
          <li key={p.id} className="flex flex-col gap-3 rounded-lg border border-outline-variant bg-surface-lowest p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-base font-semibold text-on-surface">{p.name}</p>
                <p className="text-sm text-on-surface">
                  {p.address}
                  {p.addressNote ? ` ${p.addressNote}` : ''}
                </p>
                <p className="text-sm text-on-surface-variant">{p.phones.join(' · ')}</p>
              </div>
              <span className="flex flex-wrap gap-1">
                <StatusBadge tone="neutral">{p.sourceManaged ? t.sourceManaged : t.manual}</StatusBadge>
                <StatusBadge tone={p.active ? 'success' : 'warning'}>{p.active ? t.visible : t.hidden}</StatusBadge>
              </span>
            </div>
            {editing === p.id ? (
              <PharmacyForm pharmacy={p} onDone={() => setEditing(null)} />
            ) : (
              <div className="flex flex-wrap items-start gap-3">
                {!p.sourceManaged ? (
                  <Button variant="secondary" onClick={() => setEditing(p.id)}>
                    {t.edit}
                  </Button>
                ) : null}
                {p.active ? (
                  <ConfirmAction label={t.hide} question={t.hideConfirm} onConfirm={() => setActive(p, false)} />
                ) : (
                  <Button variant="secondary" onClick={() => setActive(p, true)}>
                    {t.unhide}
                  </Button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

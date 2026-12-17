'use client';

import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { formatDateTime } from '@/lib/format';
import type { AdminClosure } from '@/lib/server/appointments';
import { useRouter } from 'next/navigation';
import { tr } from '@/messages/tr';

const t = tr.appointments.manage.closure;

/**
 * Closures that are still ahead or running (`GET /admin/units/{id}/slot-exceptions`, K-109) with a way to lift each one
 * (`DELETE /admin/slot-exceptions/{id}`): future slots reopen; bookings the closure cancelled stay cancelled.
 */
export function ClosureList({ closures, ok, services }: { closures: AdminClosure[]; ok: boolean; services: Array<{ id: string; name: string }> }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const lift = async (c: AdminClosure) => {
    setBusy(true);
    setError(null);
    setDone(null);
    const res = await bff<{ reopenedSlots?: number }>(`/bff/api/admin/slot-exceptions/${c.id}`, { method: 'DELETE' });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setDone(t.lifted.replace('{slots}', String(res.data?.reopenedSlots ?? 0)));
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-lg font-semibold text-on-surface">{t.listTitle}</h3>
      {!ok ? (
        <Banner tone="error" role="alert">
          {t.listUnavailable}
        </Banner>
      ) : closures.length ? (
        <ul className="flex flex-col gap-3">
          {closures.map((c) => (
            <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-outline-variant bg-surface-low p-3">
              <div className="min-w-0">
                <p className="text-base font-semibold text-on-surface">
                  {formatDateTime(c.startsAt)} – {formatDateTime(c.endsAt)}
                </p>
                <p className="text-sm text-on-surface">{c.serviceId ? (services.find((s) => s.id === c.serviceId)?.name ?? t.otherService) : t.wholeUnit}</p>
                <p className="text-sm text-on-surface-variant">{c.reason}</p>
              </div>
              <ConfirmAction label={t.lift} question={t.liftConfirm} busy={busy} onConfirm={() => lift(c)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-on-surface-variant">{t.noClosures}</p>
      )}
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      {done ? (
        <Banner tone="success" role="status">
          {done}
        </Banner>
      ) : null}
    </div>
  );
}

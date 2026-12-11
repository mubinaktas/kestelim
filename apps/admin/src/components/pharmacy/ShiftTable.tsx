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
import { formatDateTime } from '@/lib/format';
import { shiftRange } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';
import { ShiftForm } from './ShiftForm';
import type { AdminShift } from './types';

const t = tr.pharmacy;

export function ShiftTable({ day, shifts }: { day: string; shifts: AdminShift[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  if (!shifts.length) return <EmptyState>{t.noShifts}</EmptyState>;
  return (
    <div className="flex flex-col gap-3">
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      <ul className="flex flex-col gap-3">
        {shifts.map((s) => (
          <li key={s.id} className="flex flex-col gap-3 rounded-lg border border-outline-variant bg-surface-lowest p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-base font-semibold text-on-surface">{s.pharmacy.name}</p>
                <p className="text-base text-on-surface">{shiftRange(s.startsAt, s.endsAt)}</p>
                <p className="text-sm text-on-surface-variant">
                  {t.table.updated}: {formatDateTime(s.updatedAt)}
                </p>
              </div>
              <StatusBadge tone={s.source === 'MANUAL' ? 'warning' : 'neutral'}>{t.source[s.source] ?? s.source}</StatusBadge>
            </div>
            {s.source === 'MANUAL' ? (
              editing === s.id ? (
                <ShiftForm day={day} shift={s} onDone={() => setEditing(null)} />
              ) : (
                <div className="flex flex-wrap items-start gap-3">
                  <Button variant="secondary" onClick={() => setEditing(s.id)}>
                    {t.editShift}
                  </Button>
                  <ConfirmAction
                    label={t.deleteShift}
                    question={t.deleteShiftConfirm}
                    onConfirm={async () => {
                      setError(null);
                      const res = await bff(`/bff/api/admin/pharmacy-shifts/${s.id}`, { method: 'DELETE' });
                      if (!res.ok) return setError(res.error);
                      router.refresh();
                    }}
                  />
                </div>
              )
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { tr } from '@/messages/tr';
import { TemporaryPassword } from './TemporaryPassword';

const a = tr.staff.actions;

/** Temporary password, 2FA reset, unlock (K-030). Each closes the person's sessions on the API and is audited. */
export function StaffActions({ userId, locked }: { userId: string; locked: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [password, setPassword] = useState<string | null>(null);

  const run = async <T,>(action: string, onOk: (data: T) => void) => {
    setBusy(true);
    setError(null);
    setDone(null);
    const res = await bff<T>(`/bff/api/admin/staff/${userId}/${action}`);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onOk(res.data);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      {done ? <Banner tone="success">{done}</Banner> : null}
      {password ? <TemporaryPassword password={password} /> : null}
      <ConfirmAction
        label={a.resetPassword}
        question={a.resetPasswordConfirm}
        busy={busy}
        onConfirm={() => run<{ temporaryPassword: string }>('reset-password', (d) => setPassword(d.temporaryPassword))}
      />
      <ConfirmAction label={a.reset2fa} question={a.reset2faConfirm} busy={busy} onConfirm={() => run('reset-2fa', () => setDone(a.reset2faDone))} />
      {locked ? <ConfirmAction label={a.unlock} question={a.unlock + '?'} busy={busy} onConfirm={() => run('unlock', () => setDone(a.unlockDone))} /> : null}
    </div>
  );
}

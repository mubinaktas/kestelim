'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { tr } from '@/messages/tr';
import { RecoveryCodes } from './RecoveryCodes';

const t = tr.account;

export function RegenerateRecoveryCodes() {
  const router = useRouter();
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');

  if (codes) {
    return (
      <RecoveryCodes
        codes={codes}
        continueLabel={t.done}
        onContinue={() => {
          setCodes(null);
          router.refresh();
        }}
      />
    );
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const res = await bff<{ recoveryCodes: string[] }>('/bff/auth/recovery-codes', { body: { code } });
        setBusy(false);
        setCode('');
        if (res.ok) setCodes(res.data.recoveryCodes);
        else setError(res.error);
      }}
    >
      <p className="text-sm text-on-surface-variant">{t.regenerateHint}</p>
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      <TextField
        id="regen-code"
        name="code"
        label={tr.login.verify.code}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        required
        className="max-w-48 tracking-[0.4em]"
      />
      <div>
        <Button type="submit" variant="secondary" disabled={busy} aria-busy={busy}>
          {busy ? t.regenerating : t.regenerate}
        </Button>
      </div>
    </form>
  );
}

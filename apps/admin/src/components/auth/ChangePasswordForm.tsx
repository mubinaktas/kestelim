'use client';

import Link from 'next/link';
import { useState } from 'react';
import { LogoutButton } from '@/components/session/LogoutButton';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, passwordViolations, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { tr } from '@/messages/tr';

const t = tr.password;
const MIN_LENGTH = 12;

export function ChangePasswordForm({ forced }: { forced: boolean }) {
  const [error, setError] = useState<ApiError | null>(null);
  const [fieldError, setFieldError] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [busy, setBusy] = useState(false);

  const violations = passwordViolations(error);

  return (
    <>
      <header>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 text-base text-on-surface-variant">{forced ? t.forcedSubtitle : t.subtitle}</p>
      </header>

      {error && error.code !== 'INVALID_CREDENTIALS' ? (
        <div className="mt-6">
          <Banner tone="error" role="alert" title={violations.length ? t.violationsTitle : undefined}>
            {violations.length ? (
              <ul className="list-disc pl-5">
                {violations.map((v) => (
                  <li key={v}>{v}</li>
                ))}
              </ul>
            ) : (
              errorMessage(error)
            )}
          </Banner>
        </div>
      ) : null}

      <form
        className="mt-6 flex flex-col gap-5 rounded-lg border border-outline-variant bg-surface-lowest p-6 shadow-sm sm:p-8"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const currentPassword = String(data.get('currentPassword') ?? '');
          const newPassword = String(data.get('newPassword') ?? '');
          const confirm = String(data.get('confirmPassword') ?? '');
          setError(null);
          if (newPassword.length < MIN_LENGTH) return setFieldError({ next: t.tooShort });
          if (newPassword !== confirm) return setFieldError({ confirm: t.mismatch });
          setFieldError({});
          setBusy(true);
          const res = await bff('/bff/auth/password', { body: { currentPassword, newPassword } });
          setBusy(false);
          if (res.ok) {
            // Every panel session was closed by the API; sign in again with the new password.
            window.location.assign('/login?reason=password-changed');
            return;
          }
          if (res.error.code === 'INVALID_CREDENTIALS') setFieldError({ current: t.currentWrong });
          if (res.error.code === 'UNAUTHENTICATED') {
            window.location.assign('/login?reason=expired');
            return;
          }
          setError(res.error);
        }}
      >
        <TextField
          id="current-password"
          name="currentPassword"
          type="password"
          label={t.current}
          autoComplete="current-password"
          required
          autoFocus
          error={fieldError.current}
        />
        <TextField
          id="new-password"
          name="newPassword"
          type="password"
          label={t.next}
          hint={t.nextHint}
          autoComplete="new-password"
          minLength={MIN_LENGTH}
          maxLength={128}
          required
          error={fieldError.next}
        />
        <TextField
          id="confirm-password"
          name="confirmPassword"
          type="password"
          label={t.confirm}
          autoComplete="new-password"
          required
          error={fieldError.confirm}
        />
        <Button type="submit" fullWidth disabled={busy} aria-busy={busy}>
          {busy ? t.submitting : t.submit}
        </Button>
      </form>

      <div className="mt-4">
        {forced ? (
          <LogoutButton variant="secondary" fullWidth />
        ) : (
          <Link href="/account" className="inline-flex min-h-12 items-center font-semibold text-primary underline underline-offset-4">
            {t.back}
          </Link>
        )}
      </div>
    </>
  );
}

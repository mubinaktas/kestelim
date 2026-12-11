'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { tr } from '@/messages/tr';

type Step =
  | { kind: 'credentials' }
  | { kind: 'setup' }
  | { kind: 'verify' }
  | { kind: 'recovery-codes'; codes: string[] }
  | { kind: 'recovery-left'; left: number };

const t = tr.login;

/** Groups the base32 secret in fours so it can be typed into an authenticator app without mistakes. */
function groupSecret(secret: string): string {
  return secret.replace(/(.{4})/g, '$1 ').trim();
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '').slice(0, 6);
}

/** Full page navigation so the server renders the panel with the new session cookies. */
function enterPanel(next: string) {
  window.location.assign(next);
}

export function LoginFlow({ next, notice }: { next: string; notice?: string }) {
  const [step, setStep] = useState<Step>({ kind: 'credentials' });
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  // Move focus to the new heading on each step so screen-reader users hear where they are (CLAUDE.md §9).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step.kind]);

  const restart = (err: ApiError | null = null) => {
    setError(err);
    setStep({ kind: 'credentials' });
  };

  /** A dead challenge (5 minutes passed, or already used) can only be fixed by starting over. */
  const handleStepError = (err: ApiError) => {
    if (err.code === 'CHALLENGE_INVALID' || err.code === 'TOTP_ALREADY_ENABLED' || err.code === 'STAFF_ACCOUNT_LOCKED') restart(err);
    else setError(err);
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  const stepNumber = step.kind === 'credentials' ? 1 : step.kind === 'setup' || step.kind === 'verify' ? 2 : 3;
  const totalSteps = step.kind === 'verify' ? 2 : 3;

  let title: string = t.title;
  let subtitle: string = t.subtitle;
  if (step.kind === 'setup') ({ title, subtitle } = t.setup);
  if (step.kind === 'verify') ({ title, subtitle } = t.verify);
  if (step.kind === 'recovery-codes') ({ title, subtitle } = { title: t.recovery.title, subtitle: '' });
  if (step.kind === 'recovery-left') ({ title, subtitle } = { title: t.verify.recoveryLeftTitle, subtitle: '' });

  return (
    <>
      <header>
        <p className="text-sm font-semibold text-primary">
          {t.stepLabel.replace('{current}', String(Math.min(stepNumber, totalSteps))).replace('{total}', String(totalSteps))}
        </p>
        <h1 ref={headingRef} tabIndex={-1} className="mt-1 text-3xl font-semibold text-on-surface outline-none">
          {title}
        </h1>
        {subtitle ? <p className="mt-2 text-base text-on-surface-variant">{subtitle}</p> : null}
      </header>

      {notice && step.kind === 'credentials' && !error ? (
        <div className="mt-6">
          <Banner tone="info">{notice}</Banner>
        </div>
      ) : null}

      {error ? (
        <div className="mt-6">
          <Banner tone="error" role="alert">
            {errorMessage(error)}
            {error.requestId ? <span className="mt-1 block text-xs">{tr.errors.requestId.replace('{id}', error.requestId)}</span> : null}
          </Banner>
        </div>
      ) : null}

      {step.kind === 'credentials' ? (
        <CredentialsForm
          busy={busy}
          onSubmit={(email, password) =>
            run(async () => {
              const res = await bff<{ next: 'TOTP_SETUP' | 'TOTP_VERIFY' }>('/bff/auth/login', { body: { email, password } });
              if (!res.ok) return setError(res.error);
              setStep({ kind: res.data.next === 'TOTP_SETUP' ? 'setup' : 'verify' });
            })
          }
        />
      ) : null}

      {step.kind === 'setup' ? (
        <TotpSetup
          busy={busy}
          onLoadError={handleStepError}
          onRestart={() => restart()}
          onSubmit={(code) =>
            run(async () => {
              const res = await bff<{ recoveryCodes: string[] }>('/bff/auth/totp/activate', { body: { code } });
              if (!res.ok) return handleStepError(res.error);
              setStep({ kind: 'recovery-codes', codes: res.data.recoveryCodes });
            })
          }
        />
      ) : null}

      {step.kind === 'verify' ? (
        <TotpVerify
          busy={busy}
          onRestart={() => restart()}
          onSubmit={(input) =>
            run(async () => {
              const res = await bff<{ recoveryCodesLeft: number | null }>('/bff/auth/totp/verify', { body: input });
              if (!res.ok) return handleStepError(res.error);
              if (res.data.recoveryCodesLeft === null) enterPanel(next);
              else setStep({ kind: 'recovery-left', left: res.data.recoveryCodesLeft });
            })
          }
        />
      ) : null}

      {step.kind === 'recovery-codes' ? <RecoveryCodes codes={step.codes} onContinue={() => enterPanel(next)} /> : null}

      {step.kind === 'recovery-left' ? (
        <div className="mt-6 flex flex-col gap-5">
          <Banner tone={step.left <= 3 ? 'warning' : 'info'}>{t.verify.recoveryLeft.replace('{count}', String(step.left))}</Banner>
          <Button fullWidth onClick={() => enterPanel(next)}>
            {t.verify.continue}
          </Button>
        </div>
      ) : null}
    </>
  );
}

function Card({ children, onSubmit }: { children: ReactNode; onSubmit?: (e: FormEvent<HTMLFormElement>) => void }) {
  const className = 'mt-6 flex flex-col gap-5 rounded-lg border border-outline-variant bg-surface-lowest p-6 shadow-sm sm:p-8';
  return onSubmit ? (
    <form className={className} onSubmit={onSubmit} noValidate={false}>
      {children}
    </form>
  ) : (
    <div className={className}>{children}</div>
  );
}

function CredentialsForm({ busy, onSubmit }: { busy: boolean; onSubmit: (email: string, password: string) => void }) {
  return (
    <Card
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        onSubmit(String(data.get('email') ?? ''), String(data.get('password') ?? ''));
      }}
    >
      <TextField id="email" label={t.email} type="email" name="email" autoComplete="username" placeholder={t.emailPlaceholder} required autoFocus />
      <TextField id="password" label={t.password} type="password" name="password" autoComplete="current-password" required />
      <Button type="submit" fullWidth disabled={busy} aria-busy={busy}>
        <Icon name="lock" className="size-5" />
        {busy ? t.submitting : t.submit}
      </Button>
    </Card>
  );
}

function CodeField({ id, label, hint }: { id: string; label: string; hint?: string }) {
  const [value, setValue] = useState('');
  return (
    <TextField
      id={id}
      name="code"
      label={label}
      hint={hint}
      value={value}
      onChange={(e) => setValue(digitsOnly(e.target.value))}
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="\d{6}"
      maxLength={6}
      required
      autoFocus
      className="tracking-[0.4em]"
    />
  );
}

function TotpSetup({
  busy,
  onSubmit,
  onLoadError,
  onRestart,
}: {
  busy: boolean;
  onSubmit: (code: string) => void;
  onLoadError: (e: ApiError) => void;
  onRestart: () => void;
}) {
  const [setup, setSetup] = useState<{ secret: string; qrSvg: string } | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    // Each setup call issues a NEW secret on the API: fetch exactly once (StrictMode runs effects twice).
    if (loaded.current) return;
    loaded.current = true;
    void bff<{ secret: string; qrSvg: string }>('/bff/auth/totp/setup').then((res) => {
      if (res.ok) setSetup(res.data);
      else onLoadError(res.error);
    });
  }, [onLoadError]);

  return (
    <Card
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(String(new FormData(e.currentTarget).get('code') ?? ''));
      }}
    >
      <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-on-surface">
        {t.setup.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>

      {setup ? (
        <>
          <div
            role="img"
            aria-label={t.setup.qrAlt}
            className="mx-auto w-56 rounded-md bg-white p-2 [&_svg]:h-auto [&_svg]:w-full"
            // SVG is produced on the panel's server by the `qrcode` library from the API's otpauth URL.
            dangerouslySetInnerHTML={{ __html: setup.qrSvg }}
          />
          <details className="rounded-md bg-surface-low p-4 text-sm">
            <summary className="cursor-pointer font-semibold text-on-surface">{t.setup.manualTitle}</summary>
            <p className="mt-2 text-on-surface-variant">{t.setup.manualHint}</p>
            <p data-testid="totp-secret" className="mt-2 font-mono text-base break-all text-on-surface select-all">
              {groupSecret(setup.secret)}
            </p>
          </details>
        </>
      ) : (
        <p role="status" className="text-sm text-on-surface-variant">
          {t.setup.loading}
        </p>
      )}

      <CodeField id="setup-code" label={t.verify.code} hint={t.verify.codeHint} />
      <Button type="submit" fullWidth disabled={busy || !setup} aria-busy={busy}>
        <Icon name="shield" className="size-5" />
        {busy ? t.setup.submitting : t.setup.submit}
      </Button>
      <Button variant="secondary" fullWidth onClick={onRestart}>
        {t.restart}
      </Button>
    </Card>
  );
}

function TotpVerify({
  busy,
  onSubmit,
  onRestart,
}: {
  busy: boolean;
  onSubmit: (input: { code: string } | { recoveryCode: string }) => void;
  onRestart: () => void;
}) {
  const [useRecovery, setUseRecovery] = useState(false);
  return (
    <Card
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        onSubmit(useRecovery ? { recoveryCode: String(data.get('recoveryCode') ?? '') } : { code: String(data.get('code') ?? '') });
      }}
    >
      {useRecovery ? (
        <TextField
          id="recovery-code"
          name="recoveryCode"
          label={t.verify.recoveryCode}
          hint={t.verify.recoveryHint}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          autoFocus
          className="font-mono"
        />
      ) : (
        <CodeField id="totp-code" label={t.verify.code} hint={t.verify.codeHint} />
      )}
      <Button type="submit" fullWidth disabled={busy} aria-busy={busy}>
        <Icon name="lock" className="size-5" />
        {busy ? t.verify.submitting : t.verify.submit}
      </Button>
      <button
        type="button"
        className="min-h-12 text-left text-sm font-semibold text-primary underline underline-offset-4"
        onClick={() => setUseRecovery((v) => !v)}
      >
        {useRecovery ? t.verify.useTotp : t.verify.useRecovery}
      </button>
      <Button variant="secondary" fullWidth onClick={onRestart}>
        {t.restart}
      </Button>
    </Card>
  );
}

function RecoveryCodes({ codes, onContinue }: { codes: string[]; onContinue: () => void }) {
  const r = t.recovery;
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = [r.fileHeader, '', ...codes].join('\n');

  return (
    <div className="mt-6 flex flex-col gap-5">
      <Banner tone="warning">{r.warning}</Banner>
      <ul aria-label={r.listLabel} className="grid grid-cols-2 gap-2 rounded-lg border border-outline-variant bg-surface-lowest p-4 font-mono text-base">
        {codes.map((c) => (
          <li key={c} className="rounded-sm bg-surface-low px-3 py-2 text-center text-on-surface">
            {c}
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          variant="secondary"
          className="flex-1"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? r.copied : r.copy}
        </Button>
        <Button
          variant="secondary"
          className="flex-1"
          onClick={() => {
            const url = URL.createObjectURL(new Blob([text + '\n'], { type: 'text/plain;charset=utf-8' }));
            const a = document.createElement('a');
            a.href = url;
            a.download = r.fileName;
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          {r.download}
        </Button>
      </div>
      <label className="flex min-h-12 items-center gap-3 text-base text-on-surface">
        <input type="checkbox" className="size-6 accent-primary" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
        {r.confirm}
      </label>
      <Button fullWidth disabled={!saved} onClick={onContinue}>
        {r.continue}
      </Button>
    </div>
  );
}

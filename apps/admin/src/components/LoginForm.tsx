'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api, ApiRequestError, type LoginStep, type TokenPair } from '@/lib/api';
import { saveTokens } from '@/lib/session';
import { tr } from '@/messages/tr';
import { Banner } from './ui/Banner';
import { Button } from './ui/Button';
import { Icon } from './ui/Icon';
import { TextField } from './ui/TextField';

type Stage =
  | { kind: 'password' }
  | { kind: 'verify'; challenge: string }
  | { kind: 'setup'; challenge: string; secret: string; url: string }
  | { kind: 'recovery'; codes: string[] };

export function LoginForm() {
  const t = tr.login;
  const router = useRouter();
  const [stage, setStage] = useState<Stage>({ kind: 'password' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function fail(e: unknown) {
    if (e instanceof ApiRequestError) setError(e.status === 0 ? t.networkError : e.message || t.genericError);
    else setError(t.genericError);
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  function backToPassword() {
    setStage({ kind: 'password' });
    setPassword('');
    setCode('');
    setError('');
  }

  const submitPassword = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const step = await api<LoginStep>('/admin/auth/login', { body: { email, password } });
      setPassword('');
      setCode('');
      if (step.next === 'TOTP_SETUP') {
        const s = await api<{ secret: string; otpauthUrl: string }>('/admin/auth/totp/setup', {
          body: { challengeToken: step.challengeToken },
        });
        setStage({ kind: 'setup', challenge: step.challengeToken, secret: s.secret, url: s.otpauthUrl });
      } else {
        setStage({ kind: 'verify', challenge: step.challengeToken });
      }
    });
  };

  const submitCode = (e: FormEvent) => {
    e.preventDefault();
    if (stage.kind !== 'verify' && stage.kind !== 'setup') return;
    const challengeToken = stage.challenge;
    void run(async () => {
      if (stage.kind === 'setup') {
        const r = await api<TokenPair & { recoveryCodes: string[] }>('/admin/auth/totp/activate', {
          body: { challengeToken, code },
        });
        saveTokens(r);
        setStage({ kind: 'recovery', codes: r.recoveryCodes });
      } else {
        const r = await api<TokenPair>('/admin/auth/totp/verify', { body: { challengeToken, code } });
        saveTokens(r);
        router.push('/panel');
      }
    });
  };

  const card = 'mt-6 rounded-lg border border-outline-variant bg-surface-lowest p-6 shadow-sm sm:p-8';
  const errorBox = error ? (
    <div className="mt-6">
      <Banner tone="error" role="alert">
        {error}
      </Banner>
    </div>
  ) : null;

  if (stage.kind === 'recovery') {
    return (
      <>
        <div className={card}>
          <h2 className="text-xl font-semibold text-on-surface">{t.recoveryTitle}</h2>
          <p className="mt-2 text-sm text-on-surface-variant">{t.recoveryText}</p>
          <ul className="mt-4 grid grid-cols-2 gap-2 font-mono text-base text-on-surface">
            {stage.codes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <Button fullWidth className="mt-6" onClick={() => router.push('/panel')}>
            {t.recoveryDone}
          </Button>
        </div>
      </>
    );
  }

  if (stage.kind === 'password') {
    return (
      <>
        {errorBox}
        <form className={card} onSubmit={submitPassword}>
          <div className="flex flex-col gap-5">
            <TextField id="email" label={t.email} type="email" name="email" autoComplete="username" placeholder={t.emailPlaceholder} required value={email} onChange={(e) => setEmail(e.target.value)} />
            <TextField id="password" label={t.password} type="password" name="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <Button type="submit" fullWidth className="mt-1" disabled={busy}>
              <Icon name="lock" className="size-5" />
              {busy ? t.busy : t.next}
            </Button>
          </div>
        </form>
      </>
    );
  }

  return (
    <>
      {errorBox}
      <form className={card} onSubmit={submitCode}>
        <div className="flex flex-col gap-5">
          {stage.kind === 'setup' ? (
            <div className="flex flex-col gap-3 text-sm text-on-surface">
              <p className="font-semibold">{t.setupTitle}</p>
              <p className="text-on-surface-variant">{t.setupText}</p>
              <p className="rounded-sm bg-surface-low p-3 font-mono text-base tracking-wider break-all select-all">{stage.secret}</p>
              <a className="font-semibold text-primary underline" href={stage.url}>
                {t.setupOpenApp}
              </a>
            </div>
          ) : null}
          <TextField id="totp" label={t.totp} hint={t.totpHint} name="totp" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} className="tracking-[0.4em]" required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
          <Button type="submit" fullWidth disabled={busy || code.length !== 6}>
            <Icon name="lock" className="size-5" />
            {busy ? t.busy : stage.kind === 'setup' ? t.activate : t.submit}
          </Button>
          <Button variant="secondary" fullWidth onClick={backToPassword} disabled={busy}>
            {t.back}
          </Button>
        </div>
      </form>
    </>
  );
}

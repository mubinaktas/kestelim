'use client';

import { useState, type FormEvent } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { api, ApiRequestError, type TokenPair } from '@/lib/api';
import { tr } from '@/messages/tr';

export const CITIZEN_TOKEN_KEY = 'kestelim.citizen.tokens';

export function loadCitizenToken(): string | null {
  try {
    const saved = sessionStorage.getItem(CITIZEN_TOKEN_KEY);
    return saved ? (JSON.parse(saved) as TokenPair).accessToken : null;
  } catch {
    return null;
  }
}
export const clearCitizenToken = () => sessionStorage.removeItem(CITIZEN_TOKEN_KEY);

function installationId(): string {
  const k = 'kestelim.citizen.installation';
  let v = localStorage.getItem(k);
  if (!v) {
    v = `web-${crypto.randomUUID()}`;
    localStorage.setItem(k, v);
  }
  return v;
}

/** Phone + SMS code sign-in for citizens on the public site (CLAUDE.md §5.1). */
export function CitizenLogin({ onToken }: { onToken: (token: string) => void }) {
  const t = tr.complaintSite;
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const fail = (e: unknown) => {
    const c = e instanceof ApiRequestError ? e.code : 'DEFAULT';
    setError(t.errors[c] ?? t.errors.DEFAULT);
  };
  async function request(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/auth/otp/request', { body: { phone } });
      setSent(true);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }
  async function verify(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api<TokenPair>('/auth/otp/verify', { body: { phone, code, device: { installationId: installationId(), platform: 'WEB' } } });
      sessionStorage.setItem(CITIZEN_TOKEN_KEY, JSON.stringify(res));
      onToken(res.accessToken);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-3">
      {error ? <Banner tone="error">{error}</Banner> : null}
      {sent ? (
        <form onSubmit={verify} className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-low p-6">
          <h2 className="text-xl font-bold">{t.codeTitle}</h2>
          <p className="text-on-surface-variant">{t.codeSent}</p>
          <TextField id="code" label={t.codeLabel} inputMode="numeric" maxLength={6} autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} hint={t.devHint} />
          <div><Button type="submit" disabled={busy || code.length !== 6}>{t.verify}</Button></div>
        </form>
      ) : (
        <form onSubmit={request} className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-low p-6">
          <h2 className="text-xl font-bold">{t.phoneTitle}</h2>
          <TextField id="phone" label={t.phoneLabel} type="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} hint={t.phoneHint} />
          <div><Button type="submit" disabled={busy || phone.trim().length < 10}>{t.sendCode}</Button></div>
        </form>
      )}
    </div>
  );
}

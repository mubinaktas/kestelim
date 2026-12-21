'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { PageHero, SiteShell } from '@/components/SiteShell';
import { Select } from '@/components/FormBits';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { api, ApiRequestError, type TokenPair } from '@/lib/api';
import { tr } from '@/messages/tr';

type Category = { id: string; name: string; acceptsSubmissions: boolean; redirect: { agency: string | null; phone: string | null; note: string | null } | null };
type Categories = { emergencyNotice: string; categories: Category[] };
type Neighborhood = { id: string; name: string };
type Done = { trackingNo: string };

const TOKEN_KEY = 'kestelim.citizen.tokens';
const newKey = () => `web-${crypto.randomUUID()}`;
const installationId = () => {
  const k = 'kestelim.citizen.installation';
  let v = localStorage.getItem(k);
  if (!v) {
    v = `web-${crypto.randomUUID()}`;
    localStorage.setItem(k, v);
  }
  return v;
};

/** Citizen complaint form on the public site: phone + SMS code, then the form (CLAUDE.md §5.1, §6.4). */
export default function ComplaintSitePage() {
  const t = tr.complaintSite;
  const [token, setToken] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [cats, setCats] = useState<Categories | null>(null);
  const [neigh, setNeigh] = useState<Neighborhood[]>([]);
  const [f, setF] = useState({ kind: 'COMPLAINT', categoryId: '', title: '', description: '', neighborhoodId: '', addressText: '', kvkk: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [submitKey, setSubmitKey] = useState(newKey);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(TOKEN_KEY);
      if (saved) setToken((JSON.parse(saved) as TokenPair).accessToken);
    } catch {
      /* ignore */
    }
    api<Categories>('/complaint-categories').then(setCats).catch(() => setCats(null));
    api<Neighborhood[]>('/neighborhoods').then(setNeigh).catch(() => setNeigh([]));
  }, []);

  const fail = (e: unknown) => {
    if (e instanceof ApiRequestError && e.status === 401) {
      sessionStorage.removeItem(TOKEN_KEY);
      setToken(null);
    }
    const code = e instanceof ApiRequestError ? e.code : 'DEFAULT';
    setError(t.errors[code] ?? (e instanceof ApiRequestError && e.message ? e.message : t.errors.DEFAULT));
  };

  async function requestCode(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/auth/otp/request', { body: { phone } });
      setCodeSent(true);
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
      sessionStorage.setItem(TOKEN_KEY, JSON.stringify(res));
      setToken(res.accessToken);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError('');
    setBusy(true);
    try {
      const me = await api<{ kvkk: { currentVersion: string; consentRequired: boolean } }>('/me', { token });
      if (me.kvkk.consentRequired) await api('/me/kvkk-consent', { token, body: { version: me.kvkk.currentVersion } });
      const body = {
        kind: f.kind,
        categoryId: f.categoryId,
        title: f.title.trim(),
        description: f.description.trim(),
        ...(f.neighborhoodId ? { neighborhoodId: f.neighborhoodId } : {}),
        ...(f.addressText.trim() ? { addressText: f.addressText.trim() } : {}),
      };
      const res = await postWithKey(token, submitKey, body);
      setDone({ trackingNo: res.trackingNo });
      setSubmitKey(newKey());
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setCodeSent(false);
    setCode('');
    setDone(null);
  }

  const chosen = cats?.categories.find((c) => c.id === f.categoryId);
  const blocked = chosen !== undefined && !chosen.acceptsSubmissions;

  return (
    <SiteShell>
      <PageHero title={t.title} />
      <main className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-8">
        <p>{t.lead}</p>
        <Banner tone="error">{cats?.emergencyNotice ?? t.emergency}</Banner>
        {error ? <Banner tone="error">{error}</Banner> : null}

        {done ? (
          <div className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-low p-6">
            <h2 className="text-2xl font-bold text-primary">{t.doneTitle}</h2>
            <p>{t.doneTrack}: <b className="text-2xl">{done.trackingNo}</b></p>
            <p className="text-on-surface-variant">{t.doneNote}</p>
            <a href={`/sikayet/takip?no=${done.trackingNo}`} className="font-semibold text-primary underline">{tr.track.trackThis}</a>
            <div className="flex gap-3">
              <Button onClick={() => { setDone(null); setF({ ...f, title: '', description: '', addressText: '' }); }}>{t.another}</Button>
              <Button variant="secondary" onClick={logout}>{t.logout}</Button>
            </div>
          </div>
        ) : !token ? (
          codeSent ? (
            <form onSubmit={verify} className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-low p-6">
              <h2 className="text-xl font-bold">{t.codeTitle}</h2>
              <p className="text-on-surface-variant">{t.codeSent}</p>
              <TextField id="code" label={t.codeLabel} inputMode="numeric" maxLength={6} autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} hint={t.devHint} />
              <div><Button type="submit" disabled={busy || code.length !== 6}>{t.verify}</Button></div>
            </form>
          ) : (
            <form onSubmit={requestCode} className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-low p-6">
              <h2 className="text-xl font-bold">{t.phoneTitle}</h2>
              <TextField id="phone" label={t.phoneLabel} type="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} hint={t.phoneHint} />
              <div><Button type="submit" disabled={busy || phone.trim().length < 10}>{t.sendCode}</Button></div>
            </form>
          )
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4 rounded-md border border-outline-variant bg-surface-low p-6">
            <h2 className="text-xl font-bold">{t.formTitle}</h2>
            <Select id="kind" label={t.kind} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
              {Object.entries(t.kinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
            <Select id="cat" label={t.category} required value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}>
              <option value="">{t.pick}</option>
              {cats?.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            {blocked && chosen?.redirect ? (
              <Banner tone="warning" title={t.redirectTitle}>{[chosen.redirect.agency, chosen.redirect.phone, chosen.redirect.note].filter(Boolean).join(' · ')}</Banner>
            ) : null}
            <TextField id="title" label={t.titleLabel} required minLength={5} maxLength={120} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="desc" className="text-sm font-semibold">{t.descriptionLabel}</label>
              <textarea id="desc" required minLength={10} maxLength={2000} rows={5} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="rounded-sm border border-outline bg-surface-lowest p-3 text-base text-on-surface" />
              <p className="text-sm text-on-surface-variant">{t.descriptionHint}</p>
            </div>
            <Select id="neigh" label={t.neighborhood} value={f.neighborhoodId} onChange={(e) => setF({ ...f, neighborhoodId: e.target.value })}>
              <option value="" />
              {neigh.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
            </Select>
            <TextField id="addr" label={t.address} maxLength={300} value={f.addressText} onChange={(e) => setF({ ...f, addressText: e.target.value })} />
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" required checked={f.kvkk} onChange={(e) => setF({ ...f, kvkk: e.target.checked })} className="mt-1 size-5" />
              <span>{t.kvkk}</span>
            </label>
            <div className="flex gap-3">
              <Button type="submit" disabled={busy || blocked || !f.categoryId}>{busy ? t.sending : t.submit}</Button>
              <Button variant="secondary" onClick={logout}>{t.logout}</Button>
            </div>
          </form>
        )}
      </main>
    </SiteShell>
  );
}

const BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** `api()` cannot send the Idempotency-Key header, so this one request is made directly. */
async function postWithKey(token: string, key: string, body: unknown): Promise<{ trackingNo: string }> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/v1/complaints`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'Idempotency-Key': key },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiRequestError(0, 'NETWORK', '');
  }
  const data = (await res.json().catch(() => null)) as { complaint?: { trackingNo?: string }; code?: string; message?: string } | null;
  const trackingNo = data?.complaint?.trackingNo;
  if (!res.ok || !trackingNo) throw new ApiRequestError(res.status, data?.code ?? 'ERROR', data?.message ?? '');
  return { trackingNo };
}

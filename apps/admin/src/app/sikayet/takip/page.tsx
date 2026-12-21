'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CitizenLogin, clearCitizenToken, loadCitizenToken } from '@/components/CitizenLogin';
import { PageHero, SiteShell } from '@/components/SiteShell';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { api, ApiRequestError } from '@/lib/api';
import { tr } from '@/messages/tr';

type Item = { trackingNo: string; title: string; status: string; createdAt: string };
type Detail = {
  complaint: Item & { id: string; description: string; category: { name: string }; unitName: string | null; expectedBy: string | null; updatedAt: string };
  actions: { canComment: boolean };
  timeline: { id: string; type: string; createdAt: string; author: string; from: string | null; to: string | null; text: string | null }[];
};

const fmt = (iso: string) => new Date(iso).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Istanbul' });

export default function TrackPage() {
  const t = tr.track;
  const st = tr.complaints.status;
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [no, setNo] = useState('');
  const [mine, setMine] = useState<Item[]>([]);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [sentOk, setSentOk] = useState(false);

  const expired = (e: unknown) => {
    if (e instanceof ApiRequestError && e.status === 401) {
      clearCitizenToken();
      setToken(null);
      return true;
    }
    return false;
  };

  const open = useCallback(async (tok: string, trackingNo: string) => {
    setError('');
    setDetail(null);
    try {
      setDetail(await api<Detail>(`/complaints/${encodeURIComponent(trackingNo.trim().toUpperCase())}`, { token: tok }));
    } catch (e) {
      if (!expired(e)) setError(e instanceof ApiRequestError && e.status === 404 ? t.notFound : tr.complaintSite.errors[e instanceof ApiRequestError ? e.code : 'DEFAULT'] ?? tr.complaintSite.errors.DEFAULT);
    }
  }, [t.notFound]);

  useEffect(() => {
    const tok = loadCitizenToken();
    setToken(tok);
    setReady(true);
    const q = new URLSearchParams(window.location.search).get('no');
    if (q) setNo(q);
    if (tok) {
      api<{ items: Item[] }>('/complaints/mine?page=1&pageSize=20', { token: tok }).then((r) => setMine(r.items)).catch(expired);
      if (q) void open(tok, q);
    }
  }, [open]);

  async function sendReply(e: FormEvent) {
    e.preventDefault();
    if (!token || !detail) return;
    setSending(true);
    setError('');
    setSentOk(false);
    try {
      setDetail(await api<Detail>(`/complaints/${detail.complaint.id}/comments`, { token, body: { text: reply.trim() } }));
      setReply('');
      setSentOk(true);
    } catch (err) {
      if (!expired(err)) setError(t.replyFailed);
    } finally {
      setSending(false);
    }
  }

  const search = (e: FormEvent) => {
    e.preventDefault();
    if (token && no.trim()) void open(token, no);
  };

  return (
    <SiteShell>
      <PageHero title={t.title} />
      <main className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-8">
        <p>{t.lead}</p>
        {!ready ? null : !token ? (
          <CitizenLogin onToken={(tok) => { setToken(tok); api<{ items: Item[] }>('/complaints/mine?page=1&pageSize=20', { token: tok }).then((r) => setMine(r.items)).catch(expired); if (no.trim()) void open(tok, no); }} />
        ) : (
          <>
            <form onSubmit={search} className="flex flex-wrap items-end gap-3">
              <div className="min-w-60 flex-1"><TextField id="no" label={t.numberLabel} hint={t.numberHint} value={no} onChange={(e) => setNo(e.target.value)} /></div>
              <Button type="submit" disabled={!no.trim()}>{t.search}</Button>
            </form>
            {error ? <Banner tone="error">{error}</Banner> : null}

            {detail ? (
              <section className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-low p-6" aria-live="polite">
                <p className="text-sm font-semibold text-primary">{detail.complaint.trackingNo}</p>
                <h2 className="text-2xl font-bold">{detail.complaint.title}</h2>
                <p className="text-lg"><b>{t.status}:</b> <span className="rounded-sm bg-primary-container px-2 py-0.5 font-semibold text-on-primary-container">{st[detail.complaint.status] ?? detail.complaint.status}</span></p>
                <p className="whitespace-pre-line">{detail.complaint.description}</p>
                <dl className="grid gap-1 text-sm sm:grid-cols-2">
                  <div><dt className="inline font-semibold">{t.category}: </dt><dd className="inline">{detail.complaint.category.name}</dd></div>
                  <div><dt className="inline font-semibold">{t.unit}: </dt><dd className="inline">{detail.complaint.unitName ?? '—'}</dd></div>
                  <div><dt className="inline font-semibold">{t.sent}: </dt><dd className="inline">{fmt(detail.complaint.createdAt)}</dd></div>
                  <div><dt className="inline font-semibold">{t.updated}: </dt><dd className="inline">{fmt(detail.complaint.updatedAt)}</dd></div>
                  {detail.complaint.expectedBy ? <div><dt className="inline font-semibold">{t.expected}: </dt><dd className="inline">{fmt(detail.complaint.expectedBy)}</dd></div> : null}
                </dl>
                <h3 className="mt-2 text-lg font-bold">{t.timeline}</h3>
                {detail.timeline.length === 0 ? <p>{t.noTimeline}</p> : (
                  <ol className="flex flex-col gap-3 border-l-2 border-primary pl-4">
                    {detail.timeline.map((ev) => (
                      <li key={ev.id}>
                        <p className="text-sm text-on-surface-variant">{fmt(ev.createdAt)}</p>
                        <p className="font-semibold">
                          {ev.type === 'COMMENT' ? (ev.author === 'CITIZEN' ? t.citizenAuthor : t.systemAuthor) : t.events[ev.type] ?? ev.type}
                          {ev.type === 'STATUS_CHANGED' && ev.to ? `: ${st[ev.to] ?? ev.to}` : ''}
                        </p>
                        {ev.text ? <p className="whitespace-pre-line">{ev.text}</p> : null}
                      </li>
                    ))}
                  </ol>
                )}
                {detail.actions.canComment ? (
                  <form onSubmit={sendReply} className="mt-3 flex flex-col gap-2 border-t border-outline-variant pt-4">
                    <label htmlFor="reply" className="font-bold">{t.replyTitle}</label>
                    <textarea id="reply" required minLength={2} maxLength={2000} rows={4} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={t.replyPlaceholder} className="rounded-sm border border-outline bg-surface-lowest p-3 text-base text-on-surface" />
                    {sentOk ? <Banner tone="success">{t.replySent}</Banner> : null}
                    <div><Button type="submit" disabled={sending || reply.trim().length < 2}>{sending ? tr.complaintSite.sending : t.replySend}</Button></div>
                  </form>
                ) : null}
              </section>
            ) : null}

            <section className="flex flex-col gap-2">
              <h2 className="text-xl font-bold">{t.mine}</h2>
              {mine.length === 0 ? <p>{t.noneYet}</p> : mine.map((m) => (
                <div key={m.trackingNo} className="flex flex-wrap items-center gap-3 rounded-md border border-outline-variant bg-surface-low p-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-primary">{m.trackingNo} · {st[m.status] ?? m.status}</p>
                    <p className="font-semibold">{m.title}</p>
                    <p className="text-sm text-on-surface-variant">{fmt(m.createdAt)}</p>
                  </div>
                  <Button variant="secondary" onClick={() => { setNo(m.trackingNo); void open(token, m.trackingNo); }}>{t.open}</Button>
                </div>
              ))}
            </section>
            <div className="flex gap-3">
              <Link href="/sikayet" className="flex min-h-12 items-center rounded-sm bg-primary px-5 font-semibold text-on-primary">{t.newComplaint}</Link>
              <Button variant="secondary" onClick={() => { clearCitizenToken(); setToken(null); setDetail(null); setMine([]); }}>{t.logout}</Button>
            </div>
          </>
        )}
      </main>
    </SiteShell>
  );
}

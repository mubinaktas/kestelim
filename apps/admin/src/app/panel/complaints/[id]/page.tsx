'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Banner } from '@/components/ui/Banner';
import { ComplaintManage } from '@/components/ComplaintManage';
import { Button } from '@/components/ui/Button';
import { ApiRequestError } from '@/lib/api';
import { fmtDate, NEXT, type Detail, type Status } from '@/lib/complaints';
import { authedApi } from '@/lib/session';
import { tr } from '@/messages/tr';

const NEEDS_MESSAGE: Status[] = ['RESOLVED', 'REJECTED'];

export default function ComplaintDetailPage() {
  const t = tr.complaints;
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<Detail | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState('');
  const [note, setNote] = useState('');
  const [target, setTarget] = useState<Status | ''>('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    authedApi<Detail>(`/admin/complaints/${id}`)
      .then(setD)
      .catch((e: unknown) => setError(e instanceof ApiRequestError && e.message ? e.message : t.loadError));
  }, [id, t.loadError]);
  useEffect(load, [load]);

  async function act(path: string, body: unknown, after?: () => void): Promise<boolean> {
    setBusy(true);
    setError('');
    try {
      setD(await authedApi<Detail>(`/admin/complaints/${id}/${path}`, { body }));
      after?.();
      return true;
    } catch (e) {
      setError(e instanceof ApiRequestError && e.message ? e.message : t.actionError);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const sendReply = (e: FormEvent) => { e.preventDefault(); void act('replies', { text: reply }, () => setReply('')); };
  const sendNote = (e: FormEvent) => { e.preventDefault(); void act('notes', { text: note }, () => setNote('')); };
  const changeStatus = (e: FormEvent) => {
    e.preventDefault();
    if (!target) return;
    void act('status', { to: target, ...(message.trim() ? { message: message.trim() } : {}) }, () => { setTarget(''); setMessage(''); });
  };

  if (!d) {
    return <main className="p-8">{error ? <Banner tone="error" role="alert">{error}</Banner> : <p className="text-on-surface-variant">{tr.panel.loading}</p>}</main>;
  }
  const c = d.complaint;
  const area = 'min-h-24 w-full rounded-sm border border-outline bg-surface-lowest p-3 text-base text-on-surface';
  const box = 'rounded-lg border border-outline-variant bg-surface-lowest p-5';

  return (
    <main className="mx-auto max-w-4xl p-4 md:p-8">
      <Link href="/panel/complaints" className="font-semibold text-primary underline">{t.back}</Link>
      <h1 className="mt-3 text-2xl font-semibold text-on-surface">{c.title}</h1>
      <p className="mt-1 font-mono text-sm text-on-surface-variant">{c.trackingNo} · {t.kind[c.kind]} · {t.channel[c.channel]}</p>

      {error ? <div className="mt-4"><Banner tone="error" role="alert">{error}</Banner></div> : null}
      {c.moderationStatus === 'FLAGGED' ? (
        <div className="mt-4"><Banner tone="warning" title={t.flaggedTitle}>{c.moderationReasons.join(', ') || t.flaggedText}</Banner></div>
      ) : null}

      <section className={`${box} mt-6`}>
        <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <div><dt className="text-on-surface-variant">{t.columns[2]}</dt><dd className="font-semibold">{t.status[c.status]}</dd></div>
          <div><dt className="text-on-surface-variant">{t.columns[3]}</dt><dd className="font-semibold">{t.priority[c.priority]}</dd></div>
          <div><dt className="text-on-surface-variant">{t.category}</dt><dd>{c.categoryName}</dd></div>
          <div><dt className="text-on-surface-variant">{t.columns[4]}</dt><dd>{c.unitName ?? '—'}</dd></div>
          <div><dt className="text-on-surface-variant">{t.columns[5]}</dt><dd>{fmtDate(c.slaDueAt)} {c.slaBreached ? <span className="font-semibold text-error">· {t.slaBreached}</span> : null}</dd></div>
          <div><dt className="text-on-surface-variant">{t.address}</dt><dd>{c.addressText ?? '—'}</dd></div>
          <div className="sm:col-span-2">
            <dt className="text-on-surface-variant">{t.citizen}</dt>
            <dd>{d.citizen ? `${d.citizen.fullName ?? '—'} · ${d.citizen.phoneE164}` : c.contactName ? `${c.contactName} · ${c.contactPhone ?? ''}` : '—'}</dd>
          </div>
        </dl>
        <p className="mt-5 whitespace-pre-wrap">{c.description}</p>
      </section>

      {NEXT[c.status].length > 0 ? (
        <form onSubmit={changeStatus} className={`${box} mt-6 flex flex-col gap-3`}>
          <h2 className="text-lg font-semibold">{t.changeStatus}</h2>
          <div className="flex flex-wrap gap-2">
            {NEXT[c.status].map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={target === s}
                onClick={() => setTarget(s)}
                className={`min-h-12 rounded-sm px-4 font-semibold ${target === s ? 'bg-primary text-on-primary' : 'border border-outline text-on-surface'}`}
              >
                {t.status[s]}
              </button>
            ))}
          </div>
          {target ? (
            <>
              <label htmlFor="msg" className="text-sm font-semibold">{NEEDS_MESSAGE.includes(target) ? t.messageRequired : t.messageOptional}</label>
              <textarea id="msg" className={area} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} />
              <Button type="submit" disabled={busy || (NEEDS_MESSAGE.includes(target) && !message.trim())}>{t.apply(t.status[target])}</Button>
            </>
          ) : null}
        </form>
      ) : null}

      <ComplaintManage complaint={c} act={(path, body) => act(path, body)} busy={busy} />

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <form onSubmit={sendReply} className={`${box} flex flex-col gap-3`}>
          <h2 className="text-lg font-semibold">{t.replyTitle}</h2>
          <p className="text-sm text-on-surface-variant">{t.replyHint}</p>
          <textarea aria-label={t.replyTitle} className={area} minLength={2} maxLength={2000} value={reply} onChange={(e) => setReply(e.target.value)} />
          <Button type="submit" disabled={busy || reply.trim().length < 2}>{t.send}</Button>
        </form>
        <form onSubmit={sendNote} className={`${box} flex flex-col gap-3`}>
          <h2 className="text-lg font-semibold">{t.noteTitle}</h2>
          <p className="text-sm text-on-surface-variant">{t.noteHint}</p>
          <textarea aria-label={t.noteTitle} className={area} minLength={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
          <Button type="submit" variant="secondary" disabled={busy || note.trim().length < 2}>{t.saveNote}</Button>
        </form>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">{t.timeline}</h2>
        <ol className="mt-3 flex flex-col gap-3">
          {[...d.timeline].reverse().map((e) => (
            <li key={e.id} className={`rounded-md border p-4 text-sm ${e.visibleToCitizen ? 'border-outline-variant' : 'border-dashed border-outline bg-surface-low'}`}>
              <p className="font-semibold">
                {t.event[e.type] ?? e.type}
                {e.type === 'STATUS_CHANGED' && e.payload.from && e.payload.to ? `: ${t.status[e.payload.from as Status] ?? e.payload.from} → ${t.status[e.payload.to as Status] ?? e.payload.to}` : ''}
                {!e.visibleToCitizen ? <span className="ml-2 font-normal text-on-surface-variant">({t.internal})</span> : null}
              </p>
              {e.payload.text ? <p className="mt-1 whitespace-pre-wrap">{e.payload.text}</p> : null}
              <p className="mt-1 text-on-surface-variant">{fmtDate(e.createdAt)}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}

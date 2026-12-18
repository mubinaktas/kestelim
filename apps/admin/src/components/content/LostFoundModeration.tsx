'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/shell/States';
import { Button } from '@/components/ui/Button';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TextField } from '@/components/ui/TextField';
import { bff } from '@/lib/bff-client';
import { actionsFor, maskPhone, openReports, rejectReasonOk, REJECT_REASON_MAX, type AdminLostFound, type LostFoundView } from '@/lib/content/lost-found';
import { dayLabel } from '@/lib/content/rules';
import { formatDateTime } from '@/lib/format';
import { tr } from '@/messages/tr';
import { cardClass, Status, useAction, type Action } from './kit';

const t = tr.content.lostFound;
const statusTone = { PENDING_REVIEW: 'warning', PUBLISHED: 'success', REJECTED: 'error', CLOSED: 'neutral' } as const;

function Reject({ post, a }: { post: AdminLostFound; a: Action }) {
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  if (!asking) return <Button variant="secondary" onClick={() => setAsking(true)}>{t.reject}</Button>;
  return (
    <div className="flex w-full flex-col gap-3" role="group" aria-label={t.reject}>
      <TextField id={`lf-reject-${post.id}`} label={t.rejectReason} hint={t.rejectReasonHint} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={REJECT_REASON_MAX} />
      <div className="flex flex-wrap gap-3">
        {rejectReasonOk(reason) ? (
          <ConfirmAction label={t.rejectSend} question={t.rejectConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/lost-found/${post.id}/reject`, { body: { reason: reason.trim() } }), { message: t.rejected }))} />
        ) : (
          <Button variant="secondary" onClick={() => a.fail(t.problems.REJECT_REASON)}>
            {t.rejectSend}
          </Button>
        )}
        <Button variant="secondary" onClick={() => setAsking(false)}>
          {t.cancel}
        </Button>
      </div>
    </div>
  );
}

function Remove({ post, a }: { post: AdminLostFound; a: Action }) {
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState('');
  if (!asking) return <Button variant="secondary" onClick={() => setAsking(true)}>{t.remove}</Button>;
  return (
    <div className="flex w-full flex-col gap-3" role="group" aria-label={t.remove}>
      <TextField id={`lf-remove-${post.id}`} label={t.removeNote} hint={t.removeNoteHint} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
      <div className="flex flex-wrap gap-3">
        <ConfirmAction
          label={t.removeSend}
          question={t.removeConfirm}
          busy={a.busy}
          onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/lost-found/${post.id}/remove`, { body: note.trim() ? { note: note.trim() } : {} }), { message: t.removed }))}
        />
        <Button variant="secondary" onClick={() => setAsking(false)}>
          {t.cancel}
        </Button>
      </div>
    </div>
  );
}

function Phone({ phone }: { phone: string | null }) {
  const [shown, setShown] = useState(false);
  if (!phone) return <p className="text-sm text-on-surface-variant">{`${t.phone}: ${t.phoneNone}`}</p>;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-sm text-on-surface">{`${t.phone}: ${shown ? phone : maskPhone(phone)}`}</p>
      {!shown ? (
        <Button variant="secondary" onClick={() => setShown(true)}>
          {t.phoneReveal}
        </Button>
      ) : null}
      <p className="w-full text-sm text-on-surface-variant">{t.phoneHint}</p>
    </div>
  );
}

function PostCard({ post }: { post: AdminLostFound }) {
  const a = useAction();
  const actions = actionsFor(post);
  const reports = openReports(post.reports);
  return (
    <li className={cardClass} aria-labelledby={`lf-${post.id}-title`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={`lf-${post.id}-title`} className="text-lg font-semibold text-on-surface">
            {post.title}
          </h3>
          <p className="text-sm text-on-surface">
            {t.line
              .replace('{kind}', t.kinds[post.kind] ?? post.kind)
              .replace('{category}', t.categories[post.category] ?? post.category)
              .replace('{place}', [post.neighborhoodName, post.placeText].filter(Boolean).join(', ') || t.noPlace)}
          </p>
          <p className="text-sm text-on-surface-variant">
            {[t.eventDate.replace('{date}', dayLabel(post.eventDate)), t.created.replace('{when}', formatDateTime(post.createdAt)), post.status === 'PUBLISHED' ? t.expires.replace('{date}', formatDateTime(post.expiresAt)) : null, post.userId ? null : t.anonymized].filter(Boolean).join(' · ')}
          </p>
        </div>
        <StatusBadge tone={statusTone[post.status]}>{t.statuses[post.status] ?? post.status}</StatusBadge>
      </div>
      <p className="whitespace-pre-line text-base text-on-surface">{post.description}</p>
      {post.moderationReasons.length ? (
        <div>
          <h4 className="text-sm font-semibold text-on-surface">{t.flagged}</h4>
          <ul className="list-inside list-disc text-sm text-on-surface">
            {post.moderationReasons.map((r) => (
              <li key={r}>{t.reasons[r] ?? r}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {reports.length ? (
        <div>
          <h4 className="text-sm font-semibold text-on-surface">{t.reportsTitle.replace('{count}', String(reports.length))}</h4>
          <ul className="flex flex-col gap-1 text-sm text-on-surface">
            {reports.map((r, i) => (
              <li key={`${r.createdAt}-${i}`}>
                {t.reportLine.replace('{reason}', t.reportReasons[r.reason] ?? r.reason).replace('{when}', formatDateTime(r.createdAt))}
                {r.note ? <span className="block text-on-surface-variant">“{r.note}”</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {post.photos.length ? (
        <div>
          <h4 className="text-sm font-semibold text-on-surface">{t.photos}</h4>
          <ul className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {post.photos.map((p, i) => {
              const src = p.thumbUrl ?? p.url;
              const alt = t.photoAlt.replace('{title}', post.title).replace('{n}', String(i + 1));
              return (
                <li key={p.id}>
                  {src ? (
                    <a href={p.url ?? src} target="_blank" rel="noopener noreferrer" aria-label={`${alt} — ${t.photoOpen}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from the API */}
                      <img src={src} alt={alt} className="aspect-square w-full rounded-md bg-surface-low object-cover" />
                    </a>
                  ) : (
                    <p className="text-sm text-on-surface-variant">{t.photoMissing}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      {post.status === 'PENDING_REVIEW' || post.status === 'PUBLISHED' ? <Phone phone={post.contactPhone} /> : null}
      {post.rejectionReason ? <p className="text-sm text-on-surface">{t.rejectionReason.replace('{reason}', post.rejectionReason)}</p> : null}
      {post.closeReason ? <p className="text-sm text-on-surface">{t.closeReason.replace('{reason}', t.closeReasons[post.closeReason] ?? post.closeReason)}</p> : null}
      <Status a={a} />
      {actions.length ? (
        <div className="flex flex-wrap items-start gap-3">
          {actions.includes('approve') ? <ConfirmAction label={t.approve} question={t.approveConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/lost-found/${post.id}/approve`, { method: 'POST' }), { message: t.approved }))} /> : null}
          {actions.includes('dismissReports') ? <ConfirmAction label={t.dismiss} question={t.dismissConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/lost-found/${post.id}/dismiss-reports`, { method: 'POST' }), { message: t.dismissed }))} /> : null}
          {actions.includes('reject') ? <Reject post={post} a={a} /> : null}
          {actions.includes('remove') ? <Remove post={post} a={a} /> : null}
        </div>
      ) : null}
    </li>
  );
}

export function LostFoundModeration({ posts, view }: { posts: AdminLostFound[]; view: LostFoundView }) {
  if (!posts.length) return <EmptyState>{t.empty[view]}</EmptyState>;
  return (
    <ul className="flex flex-col gap-3">
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
    </ul>
  );
}

'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import { onBehalfProblems } from '@/lib/complaints/tools';
import type { CategoryDetail, Option } from '@/lib/server/complaints';
import { tr } from '@/messages/tr';

const t = tr.complaints.onBehalf;
const selectClass = 'min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';
const lbl = 'text-sm font-semibold text-on-surface';

/**
 * Complaint taken over the phone or at the desk (§9, K-048, K-077). One Idempotency-Key per attempt: a double click
 * or a retry after a lost answer gives the same record. Categories handled by another institution show where to
 * send the citizen instead of a form.
 */
export function OnBehalfForm({ categories, neighborhoods }: { categories: CategoryDetail[]; neighborhoods: Option[] }) {
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [categoryId, setCategoryId] = useState('');
  const [problems, setProblems] = useState<string[]>([]);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ id: string; trackingNo: string } | null>(null);
  const [formKey, setFormKey] = useState(0);
  const category = categories.find((c) => c.id === categoryId);
  const redirect = category && !category.acceptsSubmissions ? category.redirect : null;

  if (created) {
    return (
      <div className="flex flex-col gap-4" aria-live="polite">
        <Banner tone="success">{t.done}</Banner>
        <p className="font-mono text-3xl tracking-wider text-on-surface">{created.trackingNo}</p>
        <div className="flex flex-wrap gap-3">
          <Link href={`/complaints/${encodeURIComponent(created.id)}`} className="inline-flex min-h-12 items-center rounded-sm bg-primary px-5 font-semibold text-on-primary">
            {t.open}
          </Link>
          <Button
            variant="secondary"
            onClick={() => {
              setCreated(null);
              setCategoryId('');
              setKey(crypto.randomUUID());
              setFormKey((k) => k + 1);
            }}
          >
            {t.another}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      key={formKey}
      noValidate
      className="flex flex-col gap-4"
      aria-label={t.title}
      onSubmit={async (e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const text = (k: string) => String(d.get(k) ?? '').trim();
        setError(null);
        const input = { categoryId, title: text('title'), description: text('description'), contactName: text('contactName'), contactPhone: text('contactPhone') };
        const found = onBehalfProblems(input).map((p) => t.problems[p]);
        if (redirect) found.unshift(tr.errors.categoryRedirected);
        setProblems(found);
        if (found.length) return;
        setBusy(true);
        const res = await bff<{ id: string; complaint: { trackingNo: string } }>('/bff/api/admin/complaints', {
          headers: { 'idempotency-key': key },
          body: {
            channel: text('channel'),
            kind: text('kind'),
            ...input,
            neighborhoodId: text('neighborhoodId') || undefined,
            addressText: text('addressText') || undefined,
            contactName: input.contactName || undefined,
            contactPhone: input.contactPhone || undefined,
          },
        });
        setBusy(false);
        if (!res.ok) {
          // A different request needs a different key (K-031 rule): only a lost answer is retried with the same one.
          if (res.status !== 0) setKey(crypto.randomUUID());
          return setError(res.error);
        }
        setCreated({ id: res.data.id, trackingNo: res.data.complaint.trackingNo });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset className="flex flex-col gap-1">
          <legend className={lbl}>{t.channel}</legend>
          {(['PHONE', 'WALK_IN'] as const).map((c, i) => (
            <label key={c} className="flex min-h-12 items-center gap-2 text-base">
              <input type="radio" name="channel" value={c} defaultChecked={i === 0} className="size-5 accent-primary" />
              {tr.complaints.channel[c]}
            </label>
          ))}
        </fieldset>
        <fieldset className="flex flex-col gap-1">
          <legend className={lbl}>{t.kind}</legend>
          {(['COMPLAINT', 'REQUEST', 'SUGGESTION'] as const).map((k, i) => (
            <label key={k} className="flex min-h-12 items-center gap-2 text-base">
              <input type="radio" name="kind" value={k} defaultChecked={i === 0} className="size-5 accent-primary" />
              {tr.complaints.kind[k]}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="ob-category" className={lbl}>
          {t.category}
        </label>
        <select id="ob-category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={selectClass}>
          <option value="">{t.pick}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      {redirect ? (
        <Banner tone="warning">
          {t.redirected.replace('{agency}', redirect.agency ?? '—').replace('{phone}', redirect.phone ?? '—')}
          {redirect.note ? ` ${redirect.note}` : ''}
        </Banner>
      ) : null}
      <TextField id="ob-title" name="title" label={t.titleLabel} maxLength={120} />
      <TextArea id="ob-description" name="description" label={t.description} hint={t.descriptionHint} rows={5} maxLength={2000} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ob-neighborhood" className={lbl}>
            {t.neighborhood}
          </label>
          <select id="ob-neighborhood" name="neighborhoodId" defaultValue="" className={selectClass}>
            <option value="">{t.pick}</option>
            {neighborhoods.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
              </option>
            ))}
          </select>
        </div>
        <TextField id="ob-address" name="addressText" label={t.address} maxLength={300} />
        <TextField id="ob-name" name="contactName" label={t.contactName} maxLength={120} hint={t.contactHint} />
        <TextField id="ob-phone" name="contactPhone" type="tel" label={t.contactPhone} maxLength={32} />
      </div>
      {problems.length ? (
        <Banner tone="error" role="alert">
          <ul className="list-disc pl-5">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Banner>
      ) : null}
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      <div>
        <Button type="submit" disabled={busy} aria-busy={busy}>
          {busy ? t.submitting : t.submit}
        </Button>
      </div>
    </form>
  );
}

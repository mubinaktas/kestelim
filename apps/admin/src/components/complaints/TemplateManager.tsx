'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import { bff } from '@/lib/bff-client';
import type { Option, ReplyTemplate } from '@/lib/server/complaints';
import { tr } from '@/messages/tr';

const t = tr.complaints.templates;
const selectClass = 'min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';
const lbl = 'text-sm font-semibold text-on-surface';

/** New template or edit of one; unit is fixed after creation (API PATCH has no unitId). */
function TemplateForm({ tpl, units, categories, allowShared, onDone }: { tpl?: ReplyTemplate; units: Option[]; categories: Option[]; allowShared: boolean; onDone?: () => void }) {
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const idp = tpl ? `tp-${tpl.id}` : 'tp-new';
  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      aria-label={tpl ? `${t.edit}: ${tpl.title}` : t.newTitle}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const title = String(d.get('title') ?? '').trim();
        const body = String(d.get('body') ?? '').trim();
        const categoryId = String(d.get('categoryId') ?? '') || null;
        setError(null);
        if (title.length < 2 || body.length < 2) return setProblem(t.tooShort);
        setProblem(null);
        setBusy(true);
        const res = tpl
          ? await bff(`/bff/api/admin/complaint-reply-templates/${encodeURIComponent(tpl.id)}`, { method: 'PATCH', body: { title, body, categoryId } })
          : await bff('/bff/api/admin/complaint-reply-templates', { body: { title, body, categoryId, unitId: String(d.get('unitId') ?? '') || null } });
        setBusy(false);
        if (!res.ok) return setError(res.error);
        if (!tpl) form.reset();
        onDone?.();
        router.refresh();
      }}
    >
      <TextField id={`${idp}-title`} name="title" label={t.titleLabel} defaultValue={tpl?.title} maxLength={120} />
      <TextArea id={`${idp}-body`} name="body" label={t.body} rows={4} defaultValue={tpl?.body} maxLength={2000} />
      <div className="grid gap-3 sm:grid-cols-2">
        {!tpl ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${idp}-unit`} className={lbl}>
              {t.unit}
            </label>
            <select id={`${idp}-unit`} name="unitId" defaultValue={allowShared ? '' : (units[0]?.id ?? '')} className={selectClass}>
              {allowShared ? <option value="">{t.shared}</option> : null}
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${idp}-cat`} className={lbl}>
            {t.category}
          </label>
          <select id={`${idp}-cat`} name="categoryId" defaultValue={tpl?.categoryId ?? ''} className={selectClass}>
            <option value="">{t.anyCategory}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      {problem ? (
        <Banner tone="error" role="alert">
          {problem}
        </Banner>
      ) : null}
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      <div>
        <Button type="submit" disabled={busy} aria-busy={busy}>
          {tpl ? t.save : t.add}
        </Button>
      </div>
    </form>
  );
}

function TemplateRow({ tpl, units, categories, canEdit }: { tpl: ReplyTemplate; units: Option[]; categories: Option[]; canEdit: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const unitName = tpl.unitId ? (units.find((u) => u.id === tpl.unitId)?.name ?? '—') : t.shared;
  const catName = tpl.categoryId ? (categories.find((c) => c.id === tpl.categoryId)?.name ?? '—') : t.anyCategory;
  return (
    <li className="flex flex-col gap-3 rounded-lg bg-surface-lowest p-4 shadow-sm">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-on-surface">{tpl.title}</h2>
        <p className="text-sm text-on-surface-variant">{`${unitName} · ${catName}`}</p>
        <p className="whitespace-pre-line text-base text-on-surface">{tpl.body}</p>
      </div>
      {error ? (
        <Banner tone="error" role="alert">
          {errorMessage(error)}
        </Banner>
      ) : null}
      {canEdit ? (
        editing ? (
          <TemplateForm tpl={tpl} units={units} categories={categories} allowShared={false} onDone={() => setEditing(false)} />
        ) : (
          <div className="flex flex-wrap items-start gap-3">
            <Button variant="secondary" onClick={() => setEditing(true)} aria-label={`${t.edit}: ${tpl.title}`}>
              {t.edit}
            </Button>
            <ConfirmAction
              label={t.archive}
              question={t.archiveConfirm}
              busy={busy}
              onConfirm={async () => {
                setBusy(true);
                const res = await bff(`/bff/api/admin/complaint-reply-templates/${encodeURIComponent(tpl.id)}`, { method: 'PATCH', body: { active: false } });
                setBusy(false);
                if (!res.ok) return setError(res.error);
                router.refresh();
              }}
            />
          </div>
        )
      ) : null}
    </li>
  );
}

/**
 * Reply templates (K-044, K-077). UNIT_MANAGER manages their units' templates; ADMIN/SUPER_ADMIN also shared ones.
 * Shared templates are read-only for unit managers (the API answers 403).
 */
export function TemplateManager({ templates, units, categories, admin }: { templates: ReplyTemplate[]; units: Option[]; categories: Option[]; admin: boolean }) {
  const own = new Set(units.map((u) => u.id));
  return (
    <div className="flex flex-col gap-6">
      {templates.length ? (
        <ul className="flex flex-col gap-3">
          {templates.map((tpl) => (
            <TemplateRow key={tpl.id} tpl={tpl} units={units} categories={categories} canEdit={admin || (tpl.unitId !== null && own.has(tpl.unitId))} />
          ))}
        </ul>
      ) : (
        <p className="rounded-md bg-surface-low px-4 py-6 text-center text-on-surface-variant">{t.empty}</p>
      )}
      <section aria-labelledby="tp-new-h" className="flex flex-col gap-3 rounded-lg bg-surface-lowest p-5 shadow-sm">
        <h2 id="tp-new-h" className="text-xl font-semibold text-on-surface">
          {t.newTitle}
        </h2>
        <TemplateForm units={units} categories={categories} allowShared={admin} />
      </section>
    </div>
  );
}

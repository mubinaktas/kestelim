'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/shell/States';
import { Button } from '@/components/ui/Button';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { bff } from '@/lib/bff-client';
import { type AppContentItem, type AppSection, checkAppContent, linesOf, SITE_PAGES } from '@/lib/content/app-content';
import { checkSource, dayLabel, isPhone } from '@/lib/content/rules';
import { tr } from '@/messages/tr';
import { cardClass, Disclosure, SourceFields, Status, text, useAction } from './kit';

const t = tr.content.app;
const c = tr.content.common;

function ItemForm({ section, item, onDone }: { section: AppSection; item?: AppContentItem; onDone?: () => void }) {
  const a = useAction();
  const idp = item ? `app-${item.id}` : 'app-new';
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={t.save}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const v = { section, title: text(d, 'title'), body: text(d, 'body'), imageUrl: text(d, 'imageUrl'), links: text(d, 'links'), startsOn: text(d, 'startsOn'), endsOn: text(d, 'endsOn') };
        const phone = text(d, 'phone');
        const order = text(d, 'sortOrder');
        const source = text(d, 'source');
        const sourceCheckedOn = text(d, 'sourceCheckedOn');
        const problem = checkAppContent(v);
        if (problem) return a.fail(t.problems[problem]);
        if (phone && !isPhone(phone)) return a.fail(t.problems.PHONE);
        if (order && !/^\d{1,5}$/.test(order)) return a.fail(t.problems.ORDER);
        const src = checkSource(source, sourceCheckedOn);
        if (src) return a.fail(c.problems[src]);
        const body = {
          ...v,
          imageUrl: v.imageUrl || null,
          links: linesOf(v.links).join('\n') || null,
          startsOn: v.startsOn || null,
          endsOn: v.endsOn || null,
          phone: phone || null,
          place: text(d, 'place') || null,
          keywords: text(d, 'keywords') || null,
          ...(order ? { sortOrder: Number(order) } : {}),
          source,
          sourceCheckedOn,
        };
        const ok = await a.run(() => (item ? bff(`/bff/api/admin/app-content/${item.id}`, { method: 'PATCH', body }) : bff('/bff/api/admin/app-content', { body })), { message: c.saved });
        if (ok) {
          if (!item) form.reset();
          onDone?.();
        }
      }}
    >
      <Status a={a} />
      <TextField id={`${idp}-title`} name="title" label={section === 'ASK' || section === 'FAQ' ? t.question : t.name} defaultValue={item?.title} maxLength={200} required />
      <TextArea id={`${idp}-body`} name="body" label={section === 'ASK' || section === 'FAQ' ? t.answer : t.body} rows={6} defaultValue={item?.body} maxLength={6000} required />
      {section === 'ASK' || section === 'LIFE' ? <TextArea id={`${idp}-keywords`} name="keywords" label={t.keywords} hint={t.keywordsHint} rows={2} defaultValue={item?.keywords ?? ''} maxLength={4000} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${idp}-image`} name="imageUrl" type="url" label={section === 'PHOTO' ? t.imageRequired : t.image} hint={t.imageHint} defaultValue={item?.imageUrl ?? ''} maxLength={1000} />
        <TextField id={`${idp}-place`} name="place" label={t.place} defaultValue={item?.place ?? ''} maxLength={100} />
        <TextField id={`${idp}-phone`} name="phone" label={t.phone} inputMode="tel" defaultValue={item?.phone ?? ''} maxLength={20} />
        <TextField id={`${idp}-order`} name="sortOrder" label={t.order} hint={t.orderHint} inputMode="numeric" defaultValue={item?.sortOrder ?? ''} maxLength={5} />
        {section === 'DAY' || item?.startsOn ? (
          <>
            <TextField id={`${idp}-from`} name="startsOn" type="date" label={t.from} defaultValue={item?.startsOn ?? ''} />
            <TextField id={`${idp}-to`} name="endsOn" type="date" label={t.to} defaultValue={item?.endsOn ?? ''} />
          </>
        ) : null}
      </div>
      <TextArea id={`${idp}-links`} name="links" label={t.links} hint={t.linksHint} rows={3} defaultValue={item?.links ?? ''} maxLength={4000} />
      <SourceFields idp={idp} source={item?.source} checkedAt={item?.sourceCheckedOn} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.save}
        </Button>
        {item && onDone ? (
          <Button variant="secondary" onClick={onDone}>
            {c.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

export function AppContentManager({ section, items, filtered }: { section: AppSection; items: AppContentItem[]; filtered: boolean }) {
  const [editing, setEditing] = useState<string | null>(null);
  const a = useAction();
  const site = SITE_PAGES[section];
  const path = (i: AppContentItem) => `/bff/api/admin/app-content/${i.id}`;
  return (
    <div className="flex flex-col gap-4">
      <Disclosure summary={t.add.replace('{section}', t.sections[section])}>
        <ItemForm section={section} />
      </Disclosure>
      <Status a={a} />
      {items.length ? (
        <ul className="flex flex-col gap-3">
          {items.map((i) => (
            <li key={i.id} className={cardClass}>
              <div className="flex items-start gap-4">
                {i.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={i.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="hidden aspect-[4/3] w-32 shrink-0 rounded-md bg-surface-low object-cover sm:block" />
                ) : null}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h2 className="min-w-0 text-lg font-semibold text-on-surface">{i.title}</h2>
                    <StatusBadge tone={i.active ? 'success' : 'warning'}>{i.active ? t.visible : t.hidden}</StatusBadge>
                  </div>
                  <p className="mt-1 line-clamp-3 whitespace-pre-line text-base text-on-surface">{i.body.replace(/\n+/g, '\n')}</p>
                  <p className="mt-1 text-sm text-on-surface-variant">
                    {[i.place, i.startsOn ? (i.endsOn && i.endsOn !== i.startsOn ? `${dayLabel(i.startsOn)} – ${dayLabel(i.endsOn)}` : dayLabel(i.startsOn)) : null, i.phone, c.checkedLine.replace('{source}', i.source).replace('{date}', dayLabel(i.sourceCheckedOn))].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>
              {editing === i.id ? (
                <ItemForm section={section} item={i} onDone={() => setEditing(null)} />
              ) : (
                <div className="flex flex-wrap items-start gap-3">
                  <Button variant="secondary" onClick={() => setEditing(i.id)}>
                    {c.edit}
                  </Button>
                  {i.active ? (
                    <ConfirmAction label={t.hide} question={t.hideConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(path(i), { method: 'PATCH', body: { active: false } })))} />
                  ) : (
                    <Button variant="secondary" disabled={a.busy} onClick={() => void a.run(() => bff(path(i), { method: 'PATCH', body: { active: true } }))}>
                      {t.unhide}
                    </Button>
                  )}
                  <ConfirmAction label={c.delete} question={t.deleteConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(path(i), { method: 'DELETE' }), { message: c.deleted }))} />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <>
          <EmptyState>{filtered ? t.noHit : site ? t.emptySite : t.empty}</EmptyState>
          {site && !filtered ? (
            <a href={site} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center self-center rounded-md border border-outline bg-surface-lowest px-4 font-semibold text-primary hover:bg-surface-low">
              {t.openSite}
            </a>
          ) : null}
        </>
      )}
    </div>
  );
}

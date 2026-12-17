'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/shell/States';
import { Button } from '@/components/ui/Button';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { TextField } from '@/components/ui/TextField';
import { bff } from '@/lib/bff-client';
import { checkSource, dayLabel, isPhone } from '@/lib/content/rules';
import type { AdminContact } from '@/lib/content/types';
import { tr } from '@/messages/tr';
import { cardClass, Disclosure, SourceFields, Status, text, useAction } from './kit';

const t = tr.content.contacts;
const c = tr.content.common;

function ContactForm({ contact, onDone }: { contact?: AdminContact; onDone?: () => void }) {
  const a = useAction();
  const idp = contact ? `ec-${contact.id}` : 'ec-new';
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-label={t.save}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const name = text(d, 'name');
        const number = text(d, 'number');
        const category = text(d, 'category');
        const source = text(d, 'source');
        const sourceCheckedOn = text(d, 'sourceCheckedOn');
        if (name.length < 2 || category.length < 2) return a.fail(c.problems.NAME_REQUIRED);
        if (!isPhone(number)) return a.fail(c.problems.NUMBER_INVALID);
        const src = checkSource(source, sourceCheckedOn);
        if (src) return a.fail(c.problems[src]);
        const sortRaw = text(d, 'sortOrder');
        const body = { name, number, category, source, sourceCheckedOn, ...(sortRaw ? { sortOrder: Number(sortRaw) } : {}) };
        const ok = await a.run(() => (contact ? bff(`/bff/api/admin/emergency-contacts/${contact.id}`, { method: 'PATCH', body }) : bff('/bff/api/admin/emergency-contacts', { body })), { message: c.saved });
        if (ok) {
          if (!contact) form.reset();
          onDone?.();
        }
      }}
    >
      <Status a={a} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id={`${idp}-name`} name="name" label={t.name} defaultValue={contact?.name} maxLength={120} required />
        <TextField id={`${idp}-number`} name="number" label={t.number} defaultValue={contact?.number} inputMode="tel" maxLength={20} required />
        <TextField id={`${idp}-cat`} name="category" label={t.category} hint={t.categoryHint} defaultValue={contact?.category} maxLength={40} required />
        <TextField id={`${idp}-sort`} name="sortOrder" type="number" min={0} max={10000} label={t.sortOrder} hint={t.sortHint} defaultValue={contact?.sortOrder ?? ''} />
      </div>
      <SourceFields idp={idp} source={contact?.source} checkedAt={contact?.sourceCheckedAt} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={a.busy} aria-busy={a.busy}>
          {t.save}
        </Button>
        {contact && onDone ? (
          <Button variant="secondary" onClick={onDone}>
            {c.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

export function ContactManager({ contacts }: { contacts: AdminContact[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const a = useAction();
  return (
    <div className="flex flex-col gap-4">
      <Disclosure summary={t.add}>
        <ContactForm />
      </Disclosure>
      <Status a={a} />
      {contacts.length ? (
        <ul className="flex flex-col gap-3">
          {contacts.map((x) => (
            <li key={x.id} className={cardClass}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-lg font-semibold text-on-surface">
                    {x.name} · <span className="tabular-nums">{x.number}</span>
                  </p>
                  <p className="text-sm text-on-surface-variant">
                    {x.category} · {x.source ? c.checkedLine.replace('{source}', x.source).replace('{date}', dayLabel(x.sourceCheckedAt?.slice(0, 10))) : c.noSource}
                  </p>
                </div>
              </div>
              {editing === x.id ? (
                <ContactForm contact={x} onDone={() => setEditing(null)} />
              ) : (
                <div className="flex flex-wrap items-start gap-3">
                  <Button variant="secondary" onClick={() => setEditing(x.id)}>
                    {c.edit}
                  </Button>
                  <ConfirmAction label={c.delete} question={t.deleteConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/emergency-contacts/${x.id}`, { method: 'DELETE' }), { message: c.deleted }))} />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>{t.empty}</EmptyState>
      )}
    </div>
  );
}

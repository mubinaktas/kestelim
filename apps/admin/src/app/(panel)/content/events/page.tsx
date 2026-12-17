import { EventManager } from '@/components/content/EventManager';
import { SelectField } from '@/components/content/kit';
import { Pager } from '@/components/content/Pager';
import { Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage } from '@/lib/api/errors';
import type { AdminEvent, NeighborhoodOption, Page } from '@/lib/content/types';
import { canAccess } from '@/lib/nav/menu';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const LIMIT = 25;
const STATES = ['DRAFT', 'PUBLISHED', 'CANCELLED', 'ENDED'];

/** Events (K-083, K-142): CONTENT_EDITOR, ADMIN, SUPER_ADMIN. */
export default async function EventsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'events')) return <Forbidden />;
  const t = tr.content.events;
  const sp = await searchParams;
  const q = one(sp.q);
  const state = STATES.includes(one(sp.state)) ? one(sp.state) : '';
  const offset = Math.max(0, Number.parseInt(one(sp.offset), 10) || 0);
  const [list, hoods] = await Promise.all([adminGet<Page<AdminEvent>>('admin/events', { q, state, limit: LIMIT, offset }), adminGet<NeighborhoodOption[]>('admin/neighborhoods')]);
  const neighborhoods = hoods.ok ? hoods.data.map((n) => ({ id: n.id, name: n.name })) : [];
  const href = (o: number) => `/content/events?${new URLSearchParams({ ...(q ? { q } : {}), ...(state ? { state } : {}), offset: String(o) })}`;
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>
      <form method="get" className="flex flex-wrap items-end gap-3">
        <TextField id="q" name="q" type="search" label={t.search} hint={t.searchHint} defaultValue={q} />
        <SelectField id="state" name="state" label={t.filterState} defaultValue={state}>
          <option value="">{t.all}</option>
          {STATES.map((s) => (
            <option key={s} value={s}>
              {t.states[s]}
            </option>
          ))}
        </SelectField>
        <Button type="submit" variant="secondary">
          {t.show}
        </Button>
      </form>
      {list.ok ? (
        <>
          <EventManager events={list.data.items} neighborhoods={neighborhoods} />
          <Pager total={list.data.total} offset={offset} limit={LIMIT} href={href} />
        </>
      ) : (
        <Banner tone="error" role="alert">
          {errorMessage(list.error)}
        </Banner>
      )}
    </div>
  );
}

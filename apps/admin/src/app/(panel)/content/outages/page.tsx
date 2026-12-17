import { SelectField } from '@/components/content/kit';
import { OutageManager } from '@/components/content/OutageManager';
import { Pager } from '@/components/content/Pager';
import { Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { errorMessage } from '@/lib/api/errors';
import type { AdminOutage, NeighborhoodOption, Page } from '@/lib/content/types';
import { canAccess } from '@/lib/nav/menu';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const LIMIT = 50;

/** Outage notices (K-086, K-142): CONTENT_EDITOR, ADMIN, SUPER_ADMIN. */
export default async function OutagesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'outages')) return <Forbidden />;
  const t = tr.content.outages;
  const sp = await searchParams;
  const status = Object.keys(t.statuses).includes(one(sp.status)) ? one(sp.status) : '';
  const offset = Math.max(0, Number.parseInt(one(sp.offset), 10) || 0);
  const [list, hoods] = await Promise.all([adminGet<Page<AdminOutage>>('admin/outages', { status, limit: LIMIT, offset }), adminGet<NeighborhoodOption[]>('admin/neighborhoods')]);
  const neighborhoods = hoods.ok ? hoods.data.map((n) => ({ id: n.id, name: n.name })) : [];
  const href = (o: number) => `/content/outages?${new URLSearchParams({ ...(status ? { status } : {}), offset: String(o) })}`;
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>
      <form method="get" className="flex flex-wrap items-end gap-3">
        <SelectField id="status" name="status" label={t.filterStatus} defaultValue={status}>
          <option value="">{t.all}</option>
          {Object.entries(t.statuses).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </SelectField>
        <Button type="submit" variant="secondary">
          {t.show}
        </Button>
      </form>
      {list.ok ? (
        <>
          <OutageManager outages={list.data.items} neighborhoods={neighborhoods} />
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

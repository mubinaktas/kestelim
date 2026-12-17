import { SelectField } from '@/components/content/kit';
import { Pager } from '@/components/content/Pager';
import { PoiManager } from '@/components/content/PoiManager';
import { Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage } from '@/lib/api/errors';
import type { AdminPoi, NeighborhoodOption, Page } from '@/lib/content/types';
import { canAccess } from '@/lib/nav/menu';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const LIMIT = 50;

/** Map points / POI (K-084, K-142): CONTENT_EDITOR, ADMIN, SUPER_ADMIN. Pharmacies and market places come from their own screens. */
export default async function PoiPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'poi')) return <Forbidden />;
  const t = tr.content.poi;
  const sp = await searchParams;
  const q = one(sp.q);
  const category = Object.keys(t.categories).includes(one(sp.category)) ? one(sp.category) : '';
  const offset = Math.max(0, Number.parseInt(one(sp.offset), 10) || 0);
  const [list, hoods] = await Promise.all([adminGet<Page<AdminPoi>>('admin/poi', { q, category, limit: LIMIT, offset }), adminGet<NeighborhoodOption[]>('admin/neighborhoods')]);
  const neighborhoods = hoods.ok ? hoods.data.map((n) => ({ id: n.id, name: n.name })) : [];
  const href = (o: number) => `/content/poi?${new URLSearchParams({ ...(q ? { q } : {}), ...(category ? { category } : {}), offset: String(o) })}`;
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>
      <form method="get" className="flex flex-wrap items-end gap-3">
        <TextField id="q" name="q" type="search" label={t.search} defaultValue={q} />
        <SelectField id="category" name="category" label={t.filterCategory} defaultValue={category}>
          <option value="">{t.all}</option>
          {Object.entries(t.categories).map(([k, v]) => (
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
          <PoiManager items={list.data.items} neighborhoods={neighborhoods} />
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

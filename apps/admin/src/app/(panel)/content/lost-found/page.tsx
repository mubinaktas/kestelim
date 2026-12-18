import Link from 'next/link';
import { SelectField } from '@/components/content/kit';
import { LostFoundModeration } from '@/components/content/LostFoundModeration';
import { Pager } from '@/components/content/Pager';
import { Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { errorMessage } from '@/lib/api/errors';
import { LOST_FOUND_CATEGORIES, LOST_FOUND_VIEWS, parseView, viewQuery, type LostFoundList } from '@/lib/content/lost-found';
import type { NeighborhoodOption } from '@/lib/content/types';
import { canAccess } from '@/lib/nav/menu';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const LIMIT = 20;
const KINDS = ['LOST', 'FOUND'];

/** Lost & found moderation (K-088, K-126; panel K-143) with the neighbourhood filter (API K-118, panel K-163): CONTENT_EDITOR, ADMIN, SUPER_ADMIN. */
export default async function LostFoundPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'lostFound')) return <Forbidden />;
  const t = tr.content.lostFound;
  const sp = await searchParams;
  const view = parseView(one(sp.view));
  const kind = KINDS.includes(one(sp.kind)) ? one(sp.kind) : '';
  const category = (LOST_FOUND_CATEGORIES as readonly string[]).includes(one(sp.category)) ? one(sp.category) : '';
  const hood = /^[\w-]{1,64}$/.test(one(sp.hood)) ? one(sp.hood) : '';
  const offset = Math.max(0, Number.parseInt(one(sp.offset), 10) || 0);
  const page = Math.floor(offset / LIMIT) + 1;
  const [list, hoods] = await Promise.all([
    adminGet<LostFoundList>('admin/lost-found', { ...viewQuery(view), ...(kind ? { kind } : {}), ...(category ? { category } : {}), ...(hood ? { neighborhoodId: hood } : {}), page, limit: LIMIT }),
    adminGet<NeighborhoodOption[]>('admin/neighborhoods'),
  ]);
  const neighborhoods = hoods.ok ? hoods.data.map((n) => ({ id: n.id, name: n.name })) : [];
  const hoodName = neighborhoods.find((n) => n.id === hood)?.name;
  const href = (o: number, v: string = view) => `/content/lost-found?${new URLSearchParams({ view: v, ...(kind ? { kind } : {}), ...(category ? { category } : {}), ...(hood ? { hood } : {}), ...(o ? { offset: String(o) } : {}) })}`;
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>
      <nav aria-label={t.viewsLabel}>
        <ul className="flex flex-wrap gap-2">
          {LOST_FOUND_VIEWS.map((v) => (
            <li key={v}>
              <Link
                href={href(0, v)}
                aria-current={v === view ? 'page' : undefined}
                className={`inline-flex min-h-12 items-center rounded-sm border px-4 font-semibold ${v === view ? 'border-primary bg-primary text-on-primary' : 'border-outline bg-surface-lowest text-primary hover:bg-surface-low'}`}
              >
                {t.views[v]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <form method="get" className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="view" value={view} />
        <SelectField id="kind" name="kind" label={t.kind} defaultValue={kind}>
          <option value="">{t.all}</option>
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {t.kinds[k]}
            </option>
          ))}
        </SelectField>
        <SelectField id="category" name="category" label={t.category} defaultValue={category}>
          <option value="">{t.all}</option>
          {LOST_FOUND_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t.categories[c]}
            </option>
          ))}
        </SelectField>
        {neighborhoods.length ? (
          <SelectField id="hood" name="hood" label={t.hood} hint={t.hoodHint} defaultValue={hood}>
            <option value="">{t.all}</option>
            {neighborhoods.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
              </option>
            ))}
          </SelectField>
        ) : null}
        <Button type="submit" variant="secondary">
          {t.show}
        </Button>
      </form>
      {!hoods.ok ? <Banner tone="warning">{t.hoodsUnavailable}</Banner> : null}
      {hood && list.ok ? (
        <p className="text-base text-on-surface" role="status">
          {t.hoodActive.replace('{hood}', hoodName ?? t.hoodUnknown).replace('{count}', String(list.data.total))}{' '}
          <Link href={`/content/lost-found?${new URLSearchParams({ view, ...(kind ? { kind } : {}), ...(category ? { category } : {}) })}`} className="font-semibold text-primary underline">
            {t.hoodClear}
          </Link>
        </p>
      ) : null}
      {list.ok ? (
        <>
          <LostFoundModeration posts={list.data.items} view={view} />
          <Pager total={list.data.total} offset={offset} limit={LIMIT} href={(o) => href(o)} />
        </>
      ) : (
        <Banner tone="error" role="alert">
          {errorMessage(list.error)}
        </Banner>
      )}
    </div>
  );
}

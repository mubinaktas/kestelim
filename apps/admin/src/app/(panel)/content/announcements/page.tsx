import Link from 'next/link';
import { AnnouncementForm } from '@/components/content/AnnouncementForm';
import { AnnouncementList } from '@/components/content/AnnouncementList';
import { Disclosure, SelectField } from '@/components/content/kit';
import { EmptyState, Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { errorMessage } from '@/lib/api/errors';
import type { AnnouncementPage, NeighborhoodOption } from '@/lib/content/types';
import { canAccess } from '@/lib/nav/menu';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const PAGE_SIZE = 25;
const linkClass = 'inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-4 font-semibold text-primary hover:bg-surface-low';

/** Announcements (K-080, K-140): CONTENT_EDITOR, ADMIN, SUPER_ADMIN. */
export default async function AnnouncementsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'announcements')) return <Forbidden />;
  const t = tr.content.announcements;
  const sp = await searchParams;
  const type = Object.keys(t.types).includes(one(sp.type)) ? one(sp.type) : '';
  const page = Math.max(1, Number.parseInt(one(sp.page), 10) || 1);
  const [list, hoods] = await Promise.all([adminGet<AnnouncementPage>('admin/announcements', { type, page, pageSize: PAGE_SIZE }), adminGet<NeighborhoodOption[]>('admin/neighborhoods')]);
  const neighborhoods = hoods.ok ? hoods.data.map((n) => ({ id: n.id, name: n.name })) : [];
  const pages = list.ok ? Math.max(1, Math.ceil(list.data.total / PAGE_SIZE)) : 1;
  const href = (p: number) => `/content/announcements?${new URLSearchParams({ ...(type ? { type } : {}), page: String(p) })}`;
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>
      <Disclosure summary={t.add}>
        <AnnouncementForm neighborhoods={neighborhoods} />
      </Disclosure>
      <form method="get" className="flex flex-wrap items-end gap-3">
        <SelectField id="type" name="type" label={t.filterType} defaultValue={type}>
          <option value="">{t.all}</option>
          {Object.entries(t.types).map(([k, v]) => (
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
        list.data.items.length ? (
          <AnnouncementList items={list.data.items} neighborhoods={neighborhoods} />
        ) : (
          <EmptyState>{t.empty}</EmptyState>
        )
      ) : (
        <Banner tone="error" role="alert">
          {errorMessage(list.error)}
        </Banner>
      )}
      {pages > 1 ? (
        <nav aria-label={tr.content.common.pageOf.replace('{page}', String(page)).replace('{pages}', String(pages))} className="flex flex-wrap items-center gap-3">
          {page > 1 ? (
            <Link href={href(page - 1)} className={linkClass}>
              {tr.content.common.previous}
            </Link>
          ) : null}
          <span className="text-base text-on-surface">{tr.content.common.pageOf.replace('{page}', String(page)).replace('{pages}', String(pages))}</span>
          {page < pages ? (
            <Link href={href(page + 1)} className={linkClass}>
              {tr.content.common.next}
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}

import Link from 'next/link';
import { ComplaintCard } from '@/components/complaints/ComplaintCard';
import { Forbidden, PartialDataNotice } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { FilterBox } from '@/components/ui/FilterBox';
import { TextField } from '@/components/ui/TextField';
import { errorMessage } from '@/lib/api/errors';
import { filtersToApi, filtersToSearch, MODERATION_VIEWS, pageCount, parseFilters, PRIORITIES, STATUSES, type Inbox } from '@/lib/complaints/inbox';
import { canAccess, canManageComplaints } from '@/lib/nav/menu';
import { loadCategories, loadNeighborhoods } from '@/lib/server/complaints';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const selectClass = 'min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';
const PAGE_SIZE = 25;

/** Complaint inbox (K-041…K-048, K-076): STAFF, UNIT_MANAGER in their units; ADMIN, SUPER_ADMIN everywhere. */
export default async function ComplaintsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'complaints')) return <Forbidden />;
  const t = tr.complaints;
  const manager = canManageComplaints(me.role);
  const f = parseFilters(await searchParams, { manager });
  const [inbox, categories, neighborhoods] = await Promise.all([
    adminGet<Inbox>('admin/complaints', filtersToApi(f, PAGE_SIZE)),
    loadCategories(),
    loadNeighborhoods(),
  ]);
  const pages = inbox.ok ? pageCount(inbox.data.total, inbox.data.pageSize || PAGE_SIZE) : 1;
  const tabClass = (on: boolean) =>
    `inline-flex min-h-12 items-center rounded-sm px-4 font-semibold ${on ? 'bg-primary text-on-primary' : 'border border-outline bg-surface-lowest text-primary'}`;
  const pager = 'inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-4 font-semibold text-primary';

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
          <p className="mt-2 text-base text-on-surface-variant">{t.lead}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/complaints/map" className={pager}>
            {t.links.map}
          </Link>
          <Link href="/complaints/reports" className={pager}>
            {t.links.reports}
          </Link>
          {manager ? (
            <Link href="/complaints/templates" className={pager}>
              {t.links.templates}
            </Link>
          ) : null}
          <Link href="/complaints/new" className="inline-flex min-h-12 items-center rounded-sm bg-primary px-5 font-semibold text-on-primary hover:brightness-110">
            {t.links.onBehalf}
          </Link>
        </div>
      </div>

      {manager ? (
        <nav aria-label={t.filters.title} className="flex flex-wrap gap-2">
          {MODERATION_VIEWS.map((m) => (
            <Link key={m} href={`/complaints${filtersToSearch({ moderation: m, page: 1 })}`} className={tabClass(f.moderation === m)} aria-current={f.moderation === m ? 'page' : undefined}>
              {t.tabs[m]}
            </Link>
          ))}
        </nav>
      ) : null}

      <form key={filtersToSearch(f)} method="get" className="rounded-lg bg-surface-lowest px-4 py-2 shadow-sm sm:py-4" aria-label={t.filters.title}>
        {f.moderation !== 'VISIBLE' ? <input type="hidden" name="moderation" value={f.moderation} /> : null}
        <FilterBox active={[f.status, f.priority, f.categoryId, f.neighborhoodId, f.q, f.slaBreached].filter(Boolean).length} className="flex flex-col gap-4 max-sm:pb-2">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { id: 'status', label: t.filters.status, value: f.status, options: STATUSES.map((s) => ({ id: s, name: t.status[s] })) },
              { id: 'priority', label: t.filters.priority, value: f.priority, options: PRIORITIES.map((p) => ({ id: p, name: t.priority[p] })) },
              { id: 'category', label: t.filters.category, value: f.categoryId, options: categories.items },
              { id: 'neighborhood', label: t.filters.neighborhood, value: f.neighborhoodId, options: neighborhoods.items },
            ].map((s) => (
              <div key={s.id} className="flex min-w-0 flex-col gap-1.5">
                <label htmlFor={`f-${s.id}`} className="text-sm font-semibold text-on-surface">
                  {s.label}
                </label>
                <select id={`f-${s.id}`} name={s.id} defaultValue={s.value ?? ''} className={selectClass}>
                  <option value="">{t.filters.any}</option>
                  {s.options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-full min-w-56 flex-1 sm:w-auto">
              <TextField id="f-q" name="q" type="search" label={t.filters.q} defaultValue={f.q ?? ''} maxLength={100} />
            </div>
            <label className="flex min-h-12 items-center gap-3 text-base text-on-surface">
              <input type="checkbox" name="sla" value="1" defaultChecked={f.slaBreached} className="size-5 accent-primary" />
              {t.filters.sla}
            </label>
            <Button type="submit">{t.filters.apply}</Button>
            <Link href={`/complaints${filtersToSearch({ moderation: f.moderation, page: 1 })}`} className={pager}>
              {t.filters.clear}
            </Link>
          </div>
        </FilterBox>
      </form>

      <PartialDataNotice show={!categories.ok || !neighborhoods.ok} />
      {!inbox.ok ? (
        <Banner tone="error" role="alert">
          {errorMessage(inbox.error)}
        </Banner>
      ) : (
        <>
          <p className="text-base text-on-surface-variant" aria-live="polite">
            {t.total.replace('{n}', String(inbox.data.total))}
          </p>
          {inbox.data.items.length ? (
            <ul className="flex flex-col gap-3" aria-label={t.tabs[f.moderation]}>
              {inbox.data.items.map((c) => (
                <li key={c.id}>
                  <ComplaintCard c={c} back={filtersToSearch(f)} />
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className="rounded-md bg-surface-low px-4 py-6 text-center text-on-surface-variant">{t.empty}</p>
          )}
          {pages > 1 ? (
            <nav aria-label={t.page.replace('{page}', String(f.page)).replace('{pages}', String(pages))} className="flex flex-wrap items-center gap-3">
              {f.page > 1 ? (
                <Link href={`/complaints${filtersToSearch(f, { page: f.page - 1 })}`} className={pager}>
                  {t.prev}
                </Link>
              ) : null}
              <span className="text-base text-on-surface-variant">{t.page.replace('{page}', String(f.page)).replace('{pages}', String(pages))}</span>
              {f.page < pages ? (
                <Link href={`/complaints${filtersToSearch(f, { page: f.page + 1 })}`} className={pager}>
                  {t.next}
                </Link>
              ) : null}
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}

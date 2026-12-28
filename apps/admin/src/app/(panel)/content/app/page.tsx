import Link from 'next/link';
import { AppContentManager } from '@/components/content/AppContentManager';
import { Pager } from '@/components/content/Pager';
import { Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage } from '@/lib/api/errors';
import { APP_SECTIONS, type AppContentPage as Data, isAppSection, SITE_PAGES } from '@/lib/content/app-content';
import { canAccess } from '@/lib/nav/menu';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const LIMIT = 30;

/** Everything the citizen app shows that has no screen of its own here (K-276): CONTENT_EDITOR, ADMIN, SUPER_ADMIN. */
export default async function AppContentPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'appContent')) return <Forbidden />;
  const t = tr.content.app;
  const sp = await searchParams;
  const q = one(sp.q);
  const wanted = one(sp.section);
  const section = isAppSection(wanted) ? wanted : 'ASK';
  const offset = Math.max(0, Number.parseInt(one(sp.offset), 10) || 0);
  const list = await adminGet<Data>('admin/app-content', { section, q, limit: LIMIT, offset });
  const count = (s: string) => (list.ok ? (list.data.sections.find((x) => x.section === s)?.total ?? 0) : null);
  const href = (s: string, o = 0) => `/content/app?${new URLSearchParams({ section: s, ...(q && s === section ? { q } : {}), ...(o ? { offset: String(o) } : {}) })}`;
  const tabs = (
    <ul className="flex flex-wrap gap-2">
      {APP_SECTIONS.map((s) => (
        <li key={s}>
          <Link
            href={href(s)}
            aria-current={s === section ? 'page' : undefined}
            className="inline-flex min-h-12 items-center gap-2 rounded-full border border-outline-variant bg-surface-lowest px-4 text-base font-semibold text-primary hover:bg-surface-low aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-on-primary"
          >
            {t.sections[s]}
            {count(s) === null ? null : <span className="text-sm font-normal">{count(s) || (SITE_PAGES[s] ? t.fromSite : 0)}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>
      <nav aria-label={t.sectionsLabel}>
        <details key={section} className="rounded-md border border-outline-variant bg-surface-lowest px-4 py-1 open:pb-4 sm:hidden">
          <summary className="min-h-12 cursor-pointer content-center text-base font-semibold text-primary">{t.section.replace('{section}', t.sections[section])}</summary>
          {tabs}
        </details>
        <div className="hidden sm:block">{tabs}</div>
      </nav>
      <form method="get" className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="section" value={section} />
        <TextField id="q" name="q" type="search" label={t.search.replace('{section}', t.sections[section])} defaultValue={q} />
        <Button type="submit" variant="secondary">
          {t.show}
        </Button>
      </form>
      {list.ok ? (
        <>
          <AppContentManager key={section} section={section} items={list.data.items} filtered={!!q} />
          <Pager total={list.data.total} offset={offset} limit={LIMIT} href={(o) => href(section, o)} />
        </>
      ) : (
        <Banner tone="error" role="alert">
          {errorMessage(list.error)}
        </Banner>
      )}
    </div>
  );
}

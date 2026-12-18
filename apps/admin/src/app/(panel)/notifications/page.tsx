import Link from 'next/link';
import { Disclosure, SelectField } from '@/components/content/kit';
import { Pager } from '@/components/content/Pager';
import { CampaignStatusBadge } from '@/components/notifications/CampaignBits';
import { Composer } from '@/components/notifications/Composer';
import { EmptyState, Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { errorMessage } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';
import { canAccess } from '@/lib/nav/menu';
import { audiencesFor, STATUSES, type CampaignList } from '@/lib/notifications/campaigns';
import { loadUnits } from '@/lib/server/units';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const LIMIT = 20;

/** Notification centre (K-036, panel K-145): UNIT_MANAGER (own units' appointment holders), CONTENT_EDITOR, ADMIN, SUPER_ADMIN. */
export default async function NotificationsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'notifications')) return <Forbidden />;
  const t = tr.notifications;
  const sp = await searchParams;
  const status = (STATUSES as readonly string[]).includes(one(sp.status)) ? one(sp.status) : '';
  const offset = Math.max(0, Number.parseInt(one(sp.offset), 10) || 0);
  const audiences = audiencesFor(me.role);
  const [list, hoods, units] = await Promise.all([
    adminGet<CampaignList>('admin/notifications', { ...(status ? { status } : {}), page: Math.floor(offset / LIMIT) + 1, pageSize: LIMIT }),
    audiences.includes('NEIGHBORHOODS') ? adminGet<Array<{ id: string; name: string }>>('admin/neighborhoods') : null,
    audiences.includes('UNIT_APPOINTMENTS') ? loadUnits() : null,
  ]);
  const neighborhoods = hoods?.ok ? hoods.data.map((n) => ({ id: n.id, name: n.name })) : [];
  const href = (o: number) => `/notifications?${new URLSearchParams({ ...(status ? { status } : {}), ...(o ? { offset: String(o) } : {}) })}`;
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>
      <Disclosure summary={t.compose}>
        <Composer role={me.role} neighborhoods={neighborhoods} units={units?.units ?? []} />
      </Disclosure>
      <section className="flex flex-col gap-4" aria-labelledby="nc-list">
        <h2 id="nc-list" className="text-xl font-semibold text-on-surface">
          {t.list}
        </h2>
        <form method="get" className="flex flex-wrap items-end gap-3">
          <SelectField id="status" name="status" label={t.filterStatus} defaultValue={status}>
            <option value="">{t.all}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t.statuses[s]}
              </option>
            ))}
          </SelectField>
          <Button type="submit" variant="secondary">
            {t.show}
          </Button>
        </form>
        {!list.ok ? (
          <Banner tone="error" role="alert">
            {errorMessage(list.error)}
          </Banner>
        ) : list.data.items.length ? (
          <>
            <ul className="flex flex-col gap-3">
              {list.data.items.map((c) => (
                <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-outline-variant bg-surface-lowest p-4">
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold text-on-surface">{c.title}</h3>
                    <p className="text-sm text-on-surface">{c.body}</p>
                    <p className="text-sm text-on-surface-variant">{[t.categories[c.category] ?? c.category, t.audiences[c.audience] ?? c.audience, t.scheduledAt.replace('{when}', formatDateTime(c.scheduledAt)), c.status === 'SENT' ? `${t.reportRows.sent}: ${c.report.sent}` : null].filter(Boolean).join(' · ')}</p>
                    <Link href={`/notifications/${encodeURIComponent(c.id)}`} className="mt-2 inline-flex min-h-12 items-center font-semibold text-primary underline">
                      {t.detail}
                    </Link>
                  </div>
                  <CampaignStatusBadge status={c.status} />
                </li>
              ))}
            </ul>
            <Pager total={list.data.total} offset={offset} limit={LIMIT} href={href} />
          </>
        ) : (
          <EmptyState>{t.empty}</EmptyState>
        )}
      </section>
    </div>
  );
}

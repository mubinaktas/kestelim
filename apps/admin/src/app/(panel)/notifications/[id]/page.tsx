import Link from 'next/link';
import { CampaignStatusBadge, CancelCampaign } from '@/components/notifications/CampaignBits';
import { EmptyState, Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { errorMessage } from '@/lib/api/errors';
import { dayLabel } from '@/lib/content/rules';
import { formatDateTime } from '@/lib/format';
import { istanbulParts } from '@/lib/pharmacy/shifts';
import { canAccess } from '@/lib/nav/menu';
import { isCancellable, type Campaign } from '@/lib/notifications/campaigns';
import { loadUnits } from '@/lib/server/units';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

const ROWS = ['usersTargeted', 'usersOptedOut', 'usersNoDevice', 'devicesTargeted', 'sent', 'invalidTokens', 'batches', 'attempts'] as const;

/** One campaign with its delivery report (K-145). */
export default async function NotificationPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'notifications')) return <Forbidden />;
  const t = tr.notifications;
  const { id } = await params;
  const res = await adminGet<Campaign>(`admin/notifications/${encodeURIComponent(id)}`);
  const back = (
    <Link href="/notifications" className="inline-flex min-h-12 items-center font-semibold text-primary underline">
      {t.back}
    </Link>
  );
  if (!res.ok) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <div>{back}</div>
        {res.error.code === 'NOT_FOUND' ? (
          <EmptyState>{t.notFound}</EmptyState>
        ) : (
          <Banner tone="error" role="alert">
            {errorMessage(res.error)}
          </Banner>
        )}
      </div>
    );
  }
  const c = res.data;
  let target = t.audiences[c.audience] ?? c.audience;
  if (c.audience === 'NEIGHBORHOODS') target = `${target} (${t.hoodCount.replace('{n}', String(c.neighborhoodIds.length))})`;
  if (c.audience === 'USERS') target = `${target} (${t.userCount.replace('{n}', String(c.userCount))})`;
  if (c.audience === 'UNIT_APPOINTMENTS') {
    const units = await loadUnits();
    const unit = units.units.find((u) => u.id === c.unitId)?.name ?? '—';
    const day = (iso: string | null, shift = 0) => (iso ? dayLabel(istanbulParts(Date.parse(iso) - shift).date) : '—');
    target = `${target}: ${t.unitWindow.replace('{unit}', unit).replace('{from}', day(c.windowFrom)).replace('{to}', day(c.windowTo, 1))}`;
  }
  const started = c.startedAt !== null;
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>{back}</div>
      <section className="flex flex-col gap-3 rounded-lg border border-outline-variant bg-surface-lowest p-5" aria-labelledby="nc-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 id="nc-title" className="text-2xl font-semibold text-on-surface">
              {c.title}
            </h1>
            <p className="text-base text-on-surface">{c.body}</p>
          </div>
          <CampaignStatusBadge status={c.status} />
        </div>
        <ul className="flex flex-col gap-1 text-sm text-on-surface">
          <li>{t.targetLine.replace('{target}', target)}</li>
          <li>{`${t.category}: ${t.categories[c.category] ?? c.category}`}</li>
          <li>{t.scheduledAt.replace('{when}', formatDateTime(c.scheduledAt))}</li>
          {c.startedAt ? <li>{t.startedAt.replace('{when}', formatDateTime(c.startedAt))}</li> : null}
          {c.finishedAt ? <li>{t.finishedAt.replace('{when}', formatDateTime(c.finishedAt))}</li> : null}
          {c.linkType ? <li>{t.linkLine.replace('{link}', t.links[c.linkType] ?? c.linkType)}</li> : null}
        </ul>
        <CancelCampaign id={c.id} cancellable={isCancellable(c.status)} />
      </section>
      <section className="flex flex-col gap-3" aria-labelledby="nc-report">
        <h2 id="nc-report" className="text-xl font-semibold text-on-surface">
          {t.report}
        </h2>
        {started ? (
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {ROWS.map((k) => (
              <div key={k} className="flex justify-between gap-3 border-b border-outline-variant py-2">
                <dt className="text-on-surface-variant">{t.reportRows[k]}</dt>
                <dd className="font-semibold text-on-surface">{c.report[k]}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-on-surface-variant">{t.reportPending}</p>
        )}
        {c.report.lastError ? (
          <Banner tone="warning">
            {t.lastError.replace('{error}', c.report.lastError)}
          </Banner>
        ) : null}
      </section>
    </div>
  );
}

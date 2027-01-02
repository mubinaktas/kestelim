import Link from 'next/link';
import type { ReactNode } from 'react';
import { ComplaintBadges } from '@/components/complaints/Badges';
import { DutyGaps } from '@/components/pharmacy/DutyGaps';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TextField } from '@/components/ui/TextField';
import type { ApiResult } from '@/lib/server/api';
import { errorMessage } from '@/lib/api/errors';
import { isOpen, type Inbox } from '@/lib/complaints/inbox';
import { percent } from '@/lib/complaints/tools';
import { attention, canSeeSummary, formatAverage, noShowShare, topRows, type DashboardSummary, type MonthStats } from '@/lib/dashboard/summary';
import { formatDateTime } from '@/lib/format';
import { canAccess, canManageComplaints, menuFor } from '@/lib/nav/menu';
import { addDays, todayIstanbul } from '@/lib/pharmacy/shifts';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const linkClass = 'inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-4 font-semibold text-primary hover:bg-surface-low';
const panel = 'flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-lowest p-5 shadow-xs';
const heading = 'text-lg font-semibold text-on-surface';

function Stat({ label, value, href, tone = 'plain' }: { label: string; value: number; href?: string; tone?: 'plain' | 'alarm' }): ReactNode {
  const alarm = tone === 'alarm' && value > 0;
  const body = (
    <>
      <span className={`text-3xl font-semibold tabular-nums ${alarm ? 'text-error' : 'text-on-surface'}`}>{value}</span>
      <span className="text-sm text-on-surface-variant">{label}</span>
    </>
  );
  const box = 'flex flex-1 flex-col gap-1 rounded-md bg-surface-low px-4 py-3';
  return (
    <li className="flex">
      {href ? (
        <Link href={href} className={`${box} transition-colors hover:bg-surface-container`}>
          {body}
        </Link>
      ) : (
        <div className={box}>{body}</div>
      )}
    </li>
  );
}

/** A section's name with the way to its own screen at the right. */
function Head({ id, title, href, open }: { id: string; title: string; href?: string; open?: string }) {
  return (
    <div className="-my-2 flex min-h-11 flex-wrap items-center justify-between gap-x-4">
      <h3 id={id} className={heading}>
        {title}
      </h3>
      {href && open ? (
        <Link href={href} className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline">
          {open}
        </Link>
      ) : null}
    </div>
  );
}

/** What staff come for most, as the app's coloured tiles; only what the role may open. */
function quickActions(role: string): Array<{ href: string; icon: IconName; label: string; tint: string; chip: string }> {
  const a = tr.home.actions;
  const all: Array<{ on: boolean; href: string; icon: IconName; label: string; tint: string; chip: string }> = [
    { on: canAccess(role, 'complaints'), href: '/complaints/new', icon: 'message', label: a.onBehalf, tint: 'from-[#dfeaf8]', chip: 'bg-[#1b5e8c]' },
    { on: canAccess(role, 'appointments'), href: '/appointments/phone', icon: 'phone', label: a.phone, tint: 'from-[#d9f0e9]', chip: 'bg-[#0b7a66]' },
    { on: canAccess(role, 'complaints'), href: '/complaints/map', icon: 'pin', label: a.map, tint: 'from-[#fbe9d6]', chip: 'bg-[#a8570f]' },
    { on: canAccess(role, 'announcements'), href: '/content/announcements', icon: 'megaphone', label: a.announce, tint: 'from-[#d8eef5]', chip: 'bg-[#0f6f8c]' },
    { on: canAccess(role, 'notifications'), href: '/notifications', icon: 'bell', label: a.notify, tint: 'from-[#e8e3f7]', chip: 'bg-[#5b46a8]' },
    { on: canAccess(role, 'pharmacies'), href: '/content/pharmacies', icon: 'pharmacy', label: a.shift, tint: 'from-[#fbe0e2]', chip: 'bg-[#c4202e]' },
  ];
  return all.filter((x) => x.on);
}

/** Panel home: today's snapshot from `GET /admin/dashboard/summary` (K-079); content editors get shortcuts instead. */
export default async function HomePage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  const t = tr.home;
  const header = (
    <div>
      <h1 className="text-3xl font-semibold text-on-surface">{me.fullName ? t.titleName.replace('{name}', me.fullName) : t.title}</h1>
      <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-on-surface-variant">
        <span>{t.signedInAs.replace('{email}', me.email)}</span>
        <span>{t.role.replace('{role}', tr.roles[me.role] ?? me.role)}</span>
      </p>
    </div>
  );

  if (!canSeeSummary(me.role)) {
    const shortcuts = menuFor(me.role).filter((m) => m.key !== 'home' && m.key !== 'account');
    return (
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        {header}
        {canAccess(me.role, 'pharmacies') ? <DutyGaps /> : null}
        <section aria-labelledby="shortcuts" className={panel}>
          <h2 id="shortcuts" className={heading}>
            {t.shortcutsTitle}
          </h2>
          <p className="text-base text-on-surface-variant">{t.shortcutsLead}</p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {shortcuts.map((m) => (
              <li key={m.key}>
                <Link href={m.href} className="flex min-h-12 items-center gap-3 rounded-md border border-outline-variant bg-surface-low px-4 py-3 text-base font-semibold text-primary hover:bg-surface-container">
                  <Icon name={m.icon} className="size-5 shrink-0" />
                  {tr.nav.items[m.key]}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    );
  }

  const sp = await searchParams;
  const today = todayIstanbul();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(one(sp.date)) ? one(sp.date) : today;
  const complaints = canAccess(me.role, 'complaints');
  const [res, queue, month] = await Promise.all([
    adminGet<DashboardSummary>('admin/dashboard/summary', { date: day }),
    complaints ? adminGet<Inbox>('admin/complaints', { moderation: 'VISIBLE', page: 1, pageSize: 5 }) : null,
    complaints ? adminGet<MonthStats>('admin/complaint-reports/summary', { from: addDays(today, -29), to: today }) : null,
  ]);
  const manager = canManageComplaints(me.role);
  const href = (d: string) => `/?date=${d}`;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      {header}
      {canAccess(me.role, 'pharmacies') ? <DutyGaps /> : null}
      <nav aria-label={t.actions.label}>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {quickActions(me.role).map((a) => (
            <li key={a.href}>
              <Link href={a.href} className={`flex h-full min-h-28 flex-col items-center justify-center gap-2 rounded-lg bg-linear-to-b to-white to-75% px-2 py-3 text-center text-sm text-on-surface shadow-xs transition hover:shadow-sm hover:brightness-[0.98] ${a.tint}`}>
                <span className={`flex size-11 items-center justify-center rounded-sm text-white ${a.chip}`}>
                  <Icon name={a.icon} className="size-6" />
                </span>
                {a.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <section aria-labelledby="summary" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <h2 id="summary" className="text-2xl font-semibold text-on-surface">
          {t.summaryTitle}
        </h2>
        <form method="get" className="flex flex-wrap items-end gap-2">
          <TextField id="date" name="date" type="date" label={t.day} defaultValue={day} />
          <Button type="submit" variant="secondary">
            {t.show}
          </Button>
          <Link href={href(addDays(day, -1))} className={linkClass}>
            {t.prevDay}
          </Link>
          {day !== today ? (
            <Link href="/" className={linkClass}>
              {t.today}
            </Link>
          ) : null}
          <Link href={href(addDays(day, 1))} className={linkClass}>
            {t.nextDay}
          </Link>
        </form>
        </div>

        {!res.ok ? (
          <Banner tone="error" role="alert">
            {errorMessage(res.error)} {t.unavailable}
            <span className="mt-2 block">
              <Link href={href(day)} className="font-semibold underline">
                {t.refresh}
              </Link>
            </span>
          </Banner>
        ) : (
          <Summary s={res.data} manager={manager} appointmentsHref={canAccess(me.role, 'appointments') ? `/appointments?date=${res.data.date}` : canAccess(me.role, 'library') ? '/library' : undefined} complaintsHref={complaints} queue={queue} month={month} />
        )}
      </section>
    </div>
  );
}

type SummaryProps = {
  s: DashboardSummary;
  manager: boolean;
  appointmentsHref?: string;
  complaintsHref: boolean;
  /** Null for roles that do not work on complaints. */
  queue: ApiResult<Inbox> | null;
  month: ApiResult<MonthStats> | null;
};

function Summary({ s, manager, appointmentsHref, complaintsHref, queue, month }: SummaryProps) {
  const t = tr.home;
  const attn = attention(s, { manager });
  const inbox = (qs = '') => (complaintsHref ? `/complaints${qs}` : undefined);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge tone="info">{t.scope[s.scope] ?? s.scope}</StatusBadge>
        <span className="text-sm text-on-surface-variant">{t.updated.replace('{time}', formatDateTime(s.generatedAt))}</span>
      </div>

      <section aria-label={t.attentionTitle}>
        {attn.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {attn.map((a) => {
              const link = a.key === 'slaOverdue' ? inbox('?sla=1') : manager ? inbox('?moderation=FLAGGED') : undefined;
              return (
                <li key={a.key} className="*:h-full">
                  <Banner tone="warning">
                    <span className="font-semibold">{t.attention[a.key].replace('{count}', String(a.count))}</span>
                    {link ? (
                      <span className="mt-1 block">
                        <Link href={link} className="font-semibold underline">
                          {t.attentionOpen[a.key]}
                        </Link>
                      </span>
                    ) : null}
                  </Banner>
                </li>
              );
            })}
          </ul>
        ) : (
          <Banner tone="success">{t.noAttention}</Banner>
        )}
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          <section aria-labelledby="cmp" className={panel}>
            <Head id="cmp" title={t.complaints.title} href={inbox()} open={t.complaints.open_} />
            <ul className={`grid grid-cols-2 gap-3 ${manager ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
              <Stat label={t.complaints.receivedToday} value={s.complaints.receivedToday} />
              <Stat label={t.complaints.open} value={s.complaints.open} href={inbox()} />
              <Stat label={t.complaints.slaOverdue} value={s.complaints.slaOverdue} href={inbox('?sla=1')} tone="alarm" />
              {manager ? <Stat label={t.complaints.awaitingModeration} value={s.complaints.awaitingModeration} href={inbox('?moderation=FLAGGED')} /> : null}
            </ul>
          </section>
          {queue ? <Queue queue={queue} /> : null}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Appointments s={s} href={appointmentsHref} />
          {month ? <Month month={month} /> : null}
          <Satisfaction s={s} />
        </div>
      </div>
    </>
  );
}

/** The five cases whose answer is due first, so the day can start from here. */
function Queue({ queue }: { queue: ApiResult<Inbox> }) {
  const t = tr.home.queue;
  const items = queue.ok ? queue.data.items.filter((c) => isOpen(c.status)) : [];
  return (
    <section aria-labelledby="queue" className={panel}>
      <div>
        <Head id="queue" title={t.title} href="/complaints" open={t.all} />
        <p className="text-sm text-on-surface-variant">{t.lead}</p>
      </div>
      {!queue.ok ? (
        <Banner tone="warning" role="alert">
          {t.failed}
        </Banner>
      ) : items.length ? (
        <ul className="-my-2 divide-y divide-outline-variant">
          {items.map((c) => (
            <li key={c.id} className="flex flex-col gap-1.5 py-3">
              <Link href={`/complaints/${encodeURIComponent(c.id)}`} className="font-semibold text-primary underline-offset-4 hover:underline">
                {c.title}
              </Link>
              <p className="text-sm text-on-surface-variant">{[c.trackingNo, c.categoryName, c.unitName ?? tr.complaints.unassignedUnit].filter(Boolean).join(' · ')}</p>
              <ComplaintBadges c={c} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-base text-on-surface-variant">{t.none}</p>
      )}
    </section>
  );
}

function Appointments({ s, href }: { s: DashboardSummary; href?: string }) {
  const t = tr.home.appointments;
  const share = noShowShare(s.appointments);
  return (
    <section aria-labelledby="appts" className={panel}>
      <Head id="appts" title={t.title} href={href} open={t.open} />
      {s.appointments.total === 0 ? (
        <p className="text-base text-on-surface-variant">{t.none}</p>
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-3">
            <Stat label={t.total} value={s.appointments.total} href={href} />
            <Stat label={t.booked} value={s.appointments.booked} />
            <Stat label={t.completed} value={s.appointments.completed} />
            <Stat label={t.noShow} value={s.appointments.noShow} />
            <Stat label={t.cancelled} value={s.appointments.cancelled} />
          </ul>
          {share !== null ? <p className="text-sm text-on-surface-variant">{t.noShowShare.replace('{percent}', String(share))}</p> : null}
        </>
      )}
    </section>
  );
}

/** Where the reports of the last month come from: name, bar and number, so nothing hangs on the bar alone. */
function Month({ month }: { month: ApiResult<MonthStats> }) {
  const t = tr.home.month;
  return (
    <section aria-labelledby="month" className={panel}>
      <Head id="month" title={t.title} href="/complaints/reports" open={t.open} />
      {!month.ok ? (
        <Banner tone="warning" role="alert">
          {t.failed}
        </Banner>
      ) : month.data.total === 0 ? (
        <p className="text-base text-on-surface-variant">{t.none}</p>
      ) : (
        <>
          <Bars title={t.category} rows={topRows(month.data.byCategory, t.unknown)} />
          <Bars title={t.neighborhood} rows={topRows(month.data.byNeighborhood, t.unknown)} />
          <dl className="grid grid-cols-2 gap-3 border-t border-outline-variant pt-4">
            {[
              [t.resolved, String(month.data.resolved)],
              [t.slaMet, percent(month.data.slaMetRate)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-sm text-on-surface-variant">{k}</dt>
                <dd className="text-xl font-semibold text-on-surface tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}

function Bars({ title, rows }: { title: string; rows: Array<{ name: string; count: number; width: number }> }) {
  if (!rows.length) return null;
  return (
    <div>
      <h4 className="text-sm font-semibold text-on-surface">{title}</h4>
      <ul className="mt-2 flex flex-col gap-2.5">
        {rows.map((r) => (
          <li key={r.name} className="text-sm">
            <span className="flex justify-between gap-3">
              <span className="min-w-0 truncate text-on-surface">{r.name}</span>
              <span className="font-semibold tabular-nums text-on-surface">{r.count}</span>
            </span>
            <span aria-hidden="true" className="mt-1 block h-2 rounded-r-[4px] bg-tertiary" style={{ width: `${r.width}%` }} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Satisfaction({ s }: { s: DashboardSummary }) {
  const t = tr.home.satisfaction;
  const avg = formatAverage(s.satisfaction.last30DaysAverage);
  return (
    <section aria-labelledby="sat" className={panel}>
      <Head id="sat" title={t.title} />
      {avg ? (
        <p className="flex items-center gap-3 text-base text-on-surface">
          <Icon name="star" className="size-8 shrink-0 text-secondary" />
          <span>
            <strong className="text-xl tabular-nums">{t.average.replace('{avg}', avg)}</strong>
            <br />
            <span className="text-sm text-on-surface-variant">{t.ratings.replace('{count}', String(s.satisfaction.ratings))}</span>
          </span>
        </p>
      ) : (
        <p className="text-base text-on-surface-variant">{t.none}</p>
      )}
    </section>
  );
}

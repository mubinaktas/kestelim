import Link from 'next/link';
import type { ReactNode } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TextField } from '@/components/ui/TextField';
import { errorMessage } from '@/lib/api/errors';
import { attention, canSeeSummary, formatAverage, noShowShare, type DashboardSummary } from '@/lib/dashboard/summary';
import { formatDateTime } from '@/lib/format';
import { canAccess, canManageComplaints, menuFor } from '@/lib/nav/menu';
import { addDays, todayIstanbul } from '@/lib/pharmacy/shifts';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const linkClass = 'inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-4 font-semibold text-primary hover:bg-surface-low';
const panel = 'flex flex-col gap-4 rounded-lg bg-surface-lowest p-5 shadow-sm';

function Stat({ label, value, href }: { label: string; value: number; href?: string }): ReactNode {
  const body = (
    <>
      <span className="text-3xl font-semibold text-on-surface tabular-nums">{value}</span>
      <span className="text-sm text-on-surface-variant">{label}</span>
    </>
  );
  const box = 'flex min-w-32 flex-1 flex-col gap-1 rounded-md border border-outline-variant bg-surface-low p-4';
  return (
    <li className="flex">
      {href ? (
        <Link href={href} className={`${box} hover:bg-surface-container`}>
          {body}
        </Link>
      ) : (
        <div className={box}>{body}</div>
      )}
    </li>
  );
}

/** Panel home: today's snapshot from `GET /admin/dashboard/summary` (K-079); content editors get shortcuts instead. */
export default async function HomePage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  const t = tr.home;
  const header = (
    <div>
      <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
      <p className="mt-2 text-base text-on-surface">{t.signedInAs.replace('{email}', me.email)}</p>
      <p className="text-base text-on-surface-variant">{t.role.replace('{role}', tr.roles[me.role] ?? me.role)}</p>
    </div>
  );

  if (!canSeeSummary(me.role)) {
    const shortcuts = menuFor(me.role).filter((m) => m.key !== 'home' && m.key !== 'account');
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        {header}
        <section aria-labelledby="shortcuts" className={panel}>
          <h2 id="shortcuts" className="text-xl font-semibold text-on-surface">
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
  const res = await adminGet<DashboardSummary>('admin/dashboard/summary', { date: day });
  const manager = canManageComplaints(me.role);
  const href = (d: string) => `/?date=${d}`;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      {header}
      <section aria-labelledby="summary" className="flex flex-col gap-4">
        <h2 id="summary" className="text-2xl font-semibold text-on-surface">
          {t.summaryTitle}
        </h2>
        <form method="get" className="flex flex-wrap items-end gap-3">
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
          <Summary s={res.data} manager={manager} appointmentsHref={canAccess(me.role, 'appointments') ? `/appointments?date=${res.data.date}` : canAccess(me.role, 'library') ? '/library' : undefined} complaintsHref={canAccess(me.role, 'complaints')} />
        )}
      </section>
    </div>
  );
}

function Summary({ s, manager, appointmentsHref, complaintsHref }: { s: DashboardSummary; manager: boolean; appointmentsHref?: string; complaintsHref: boolean }) {
  const t = tr.home;
  const attn = attention(s, { manager });
  const share = noShowShare(s.appointments);
  const avg = formatAverage(s.satisfaction.last30DaysAverage);
  const inbox = (qs = '') => (complaintsHref ? `/complaints${qs}` : undefined);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge tone="info">{t.scope[s.scope] ?? s.scope}</StatusBadge>
        <span className="text-sm text-on-surface-variant">{t.updated.replace('{time}', formatDateTime(s.generatedAt))}</span>
      </div>

      <section aria-labelledby="attention" className={panel}>
        <h3 id="attention" className="text-xl font-semibold text-on-surface">
          {t.attentionTitle}
        </h3>
        {attn.length ? (
          <ul className="flex flex-col gap-3">
            {attn.map((a) => {
              const link = a.key === 'slaOverdue' ? inbox('?sla=1') : manager ? inbox('?moderation=FLAGGED') : undefined;
              return (
                <li key={a.key}>
                  <Banner tone="warning">
                    {t.attention[a.key].replace('{count}', String(a.count))}
                    {link ? (
                      <span className="mt-2 block">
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

      <section aria-labelledby="appts" className={panel}>
        <h3 id="appts" className="text-xl font-semibold text-on-surface">
          {t.appointments.title}
        </h3>
        {s.appointments.total === 0 ? (
          <p className="text-base text-on-surface-variant">{t.appointments.none}</p>
        ) : (
          <>
            <ul className="flex flex-wrap gap-3">
              <Stat label={t.appointments.total} value={s.appointments.total} href={appointmentsHref} />
              <Stat label={t.appointments.booked} value={s.appointments.booked} />
              <Stat label={t.appointments.completed} value={s.appointments.completed} />
              <Stat label={t.appointments.noShow} value={s.appointments.noShow} />
              <Stat label={t.appointments.cancelled} value={s.appointments.cancelled} />
            </ul>
            {share !== null ? <p className="text-sm text-on-surface-variant">{t.appointments.noShowShare.replace('{percent}', String(share))}</p> : null}
          </>
        )}
        {appointmentsHref ? (
          <div>
            <Link href={appointmentsHref} className={linkClass}>
              {t.appointments.open}
            </Link>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="cmp" className={panel}>
        <h3 id="cmp" className="text-xl font-semibold text-on-surface">
          {t.complaints.title}
        </h3>
        <ul className="flex flex-wrap gap-3">
          <Stat label={t.complaints.receivedToday} value={s.complaints.receivedToday} />
          <Stat label={t.complaints.open} value={s.complaints.open} href={inbox()} />
          <Stat label={t.complaints.slaOverdue} value={s.complaints.slaOverdue} href={inbox('?sla=1')} />
          {manager ? <Stat label={t.complaints.awaitingModeration} value={s.complaints.awaitingModeration} href={inbox('?moderation=FLAGGED')} /> : null}
        </ul>
        {complaintsHref ? (
          <div>
            <Link href="/complaints" className={linkClass}>
              {t.complaints.open_}
            </Link>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="sat" className={panel}>
        <h3 id="sat" className="text-xl font-semibold text-on-surface">
          {t.satisfaction.title}
        </h3>
        {avg ? (
          <p className="text-base text-on-surface">
            <strong className="text-3xl tabular-nums">{t.satisfaction.average.replace('{avg}', avg)}</strong>
            <br />
            <span className="text-sm text-on-surface-variant">{t.satisfaction.ratings.replace('{count}', String(s.satisfaction.ratings))}</span>
          </p>
        ) : (
          <p className="text-base text-on-surface-variant">{t.satisfaction.none}</p>
        )}
      </section>
    </>
  );
}

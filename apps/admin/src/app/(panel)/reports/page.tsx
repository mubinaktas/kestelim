import Link from 'next/link';
import type { ReactNode } from 'react';
import { SelectField } from '@/components/content/kit';
import { EmptyState, Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage } from '@/lib/api/errors';
import { dayLabel } from '@/lib/content/rules';
import { formatDateTime } from '@/lib/format';
import { canAccess } from '@/lib/nav/menu';
import { todayIstanbul } from '@/lib/pharmacy/shifts';
import { busiestHours, hourLabel, pct, ratingLabel, reportQuery, shiftAnchor, starShares, type AppointmentReport } from '@/lib/reports/appointments';
import { loadUnits } from '@/lib/server/units';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
type Satisfaction = { satisfaction: { count: number; average: number | null; distribution: Record<string, number> } };
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const t = tr.reports;
const section = 'flex flex-col gap-3 rounded-lg bg-surface-lowest p-5 shadow-sm';
const linkBtn = 'inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-4 font-semibold text-primary hover:bg-surface-low';

function Table({ caption, head, rows }: { caption: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] text-left text-base">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-outline-variant">
            {head.map((h, i) => (
              <th key={h} scope="col" className={`py-2 font-semibold ${i ? 'text-right' : ''}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className="border-b border-outline-variant last:border-0">
              {r.map((cell, i) => (i === 0 ? <th key={i} scope="row" className="py-2 pr-3 font-normal">{cell}</th> : <td key={i} className="py-2 text-right tabular-nums">{cell}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Section({ id, title, hint, children }: { id: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className={section} aria-labelledby={id}>
      <h2 id={id} className="text-xl font-semibold text-on-surface">
        {title}
      </h2>
      {hint ? <p className="text-sm text-on-surface-variant">{hint}</p> : null}
      {children}
    </section>
  );
}

/** Appointment & library usage report + complaint satisfaction (K-038, K-047; panel K-146). */
export default async function ReportsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'reports')) return <Forbidden />;
  const sp = await searchParams;
  const today = todayIstanbul();
  const input = { period: one(sp.period), date: one(sp.date), from: one(sp.from), to: one(sp.to), unitId: one(sp.unit) };
  const { query, period, fixed } = reportQuery(input, today);
  const [res, units] = await Promise.all([adminGet<AppointmentReport>('admin/appointment-reports/summary', query), loadUnits()]);
  const wantsSatisfaction = canAccess(me.role, 'complaints') && res.ok;
  const sat = wantsSatisfaction ? await adminGet<Satisfaction>('admin/complaint-reports/summary', { from: res.data.from, to: res.data.to }) : null;
  const qs = new URLSearchParams(query).toString();
  const anchor = query.date ?? today;
  const nav = (dir: -1 | 1) => `/reports?${new URLSearchParams({ period, date: shiftAnchor(period === 'month' ? 'month' : 'week', anchor, dir), ...(query.unitId ? { unit: query.unitId } : {}) })}`;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>
      <form method="get" className="flex flex-wrap items-end gap-3">
        <SelectField id="rp-period" name="period" label={t.period} defaultValue={period}>
          {(['week', 'month', 'custom'] as const).map((p) => (
            <option key={p} value={p}>
              {t.periods[p]}
            </option>
          ))}
        </SelectField>
        <TextField id="rp-date" name="date" type="date" label={t.date} defaultValue={query.date ?? today} />
        <TextField id="rp-from" name="from" type="date" label={t.from} hint={t.customHint} defaultValue={query.from ?? input.from} />
        <TextField id="rp-to" name="to" type="date" label={t.to} defaultValue={query.to ?? input.to} />
        {units.units.length > 1 ? (
          <SelectField id="rp-unit" name="unit" label={t.unit} defaultValue={query.unitId ?? ''}>
            <option value="">{t.allUnits}</option>
            {units.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </SelectField>
        ) : null}
        <Button type="submit" variant="secondary">
          {t.show}
        </Button>
      </form>
      {fixed ? <Banner tone="warning">{t.fixed}</Banner> : null}
      {!res.ok ? (
        <Banner tone="error" role="alert">
          {errorMessage(res.error)}
        </Banner>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xl font-semibold text-on-surface">{t.range.replace('{from}', dayLabel(res.data.from)).replace('{to}', dayLabel(res.data.to))}</p>
              <p className="text-sm text-on-surface-variant">{t.generatedAt.replace('{when}', formatDateTime(res.data.generatedAt))}</p>
            </div>
            {period !== 'custom' ? (
              <nav aria-label={t.period} className="flex flex-wrap gap-2">
                <Link href={nav(-1)} className={linkBtn}>
                  {t.previous}
                </Link>
                <Link href={nav(1)} className={linkBtn}>
                  {t.next}
                </Link>
              </nav>
            ) : null}
          </div>
          <div className="flex flex-wrap items-start gap-3">
            <a href={`/bff/api/admin/appointment-reports/export.xlsx?${qs}`} download className="inline-flex min-h-12 items-center rounded-sm bg-primary px-5 font-semibold text-on-primary" aria-describedby="rp-dl-hint">
              {t.xlsx}
            </a>
            <a href={`/bff/api/admin/appointment-reports/export.csv?${qs}`} download className={linkBtn} aria-describedby="rp-dl-hint">
              {t.csv}
            </a>
            <p id="rp-dl-hint" className="w-full text-sm text-on-surface-variant">
              {t.downloadHint}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {(
              [
                ['total', String(res.data.totals.total)],
                ['completed', String(res.data.totals.completed)],
                ['noShow', String(res.data.totals.noShow)],
                ['booked', String(res.data.totals.booked)],
                ['cancelledByUser', String(res.data.totals.cancelledByUser)],
                ['cancelledByUnit', String(res.data.totals.cancelledByUnit)],
                ['utilization', pct(res.data.totals.utilizationPct)],
                ['noShowRate', pct(res.data.totals.noShowRatePct)],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="rounded-lg bg-surface-lowest p-4 shadow-sm">
                <dt className="text-sm text-on-surface-variant">{t.tiles[k]}</dt>
                <dd className="text-2xl font-semibold text-on-surface tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-on-surface-variant">{`${t.tiles.utilization}: ${t.utilizationHint} ${t.tiles.noShowRate}: ${t.noShowHint}`}</p>
          <Section id="rp-channels" title={t.channels}>
            <Table caption={t.channels} head={[t.cols.name, t.cols.total]} rows={Object.entries(res.data.totals.byChannel).map(([k, n]) => [t.channel[k] ?? k, n])} />
          </Section>
          {res.data.units.length > 1 ? (
            <Section id="rp-units" title={t.units}>
              <Table caption={t.units} head={[t.cols.name, t.cols.total, t.cols.completed, t.cols.noShow, t.cols.capacity, t.cols.utilization, t.cols.noShowRate]} rows={res.data.units.map((u) => [u.name, u.total, u.completed, u.noShow, u.offeredCapacity, pct(u.utilizationPct), pct(u.noShowRatePct)])} />
            </Section>
          ) : null}
          <Section id="rp-services" title={t.services}>
            {res.data.services.length ? (
              <Table caption={t.services} head={[t.cols.name, t.cols.total, t.cols.completed, t.cols.noShow, t.cols.cancelled, t.cols.utilization]} rows={res.data.services.map((s) => [`${s.name} · ${s.unitName}`, s.total, s.completed, s.noShow, s.cancelledByUser + s.cancelledByUnit, pct(s.utilizationPct)])} />
            ) : (
              <EmptyState>{t.empty}</EmptyState>
            )}
          </Section>
          <Section id="rp-hours" title={t.hours} hint={t.hoursHint}>
            {busiestHours(res.data.hours).length ? (
              <Table caption={t.hours} head={[t.cols.hour, t.cols.appointments, t.cols.library]} rows={busiestHours(res.data.hours).map((h) => [hourLabel(h.hour), h.appointments, h.libraryReservations])} />
            ) : (
              <EmptyState>{t.empty}</EmptyState>
            )}
          </Section>
          <Section id="rp-days" title={t.days}>
            <Table caption={t.days} head={[t.cols.date, t.cols.total, t.cols.completed, t.cols.noShow, t.cols.cancelled]} rows={res.data.days.map((d) => [dayLabel(d.date), d.total, d.completed, d.noShow, d.cancelled])} />
          </Section>
          {res.data.library.length ? (
            <Section id="rp-library" title={t.library}>
              <Table caption={t.library} head={[t.cols.name, t.libraryCols.total, t.libraryCols.checkedIn, t.libraryCols.noShow, t.libraryCols.cancelled, t.libraryCols.usedHours, t.libraryCols.noShowRate]} rows={res.data.library.map((l) => [l.name, l.total, l.checkedIn, l.noShow, l.cancelled, l.usedHours.toLocaleString('tr-TR'), pct(l.noShowRatePct)])} />
            </Section>
          ) : null}
          {sat ? (
            <Section id="rp-sat" title={t.satisfaction} hint={t.satisfactionLead}>
              {!sat.ok ? (
                <Banner tone="error">{errorMessage(sat.error)}</Banner>
              ) : sat.data.satisfaction.count ? (
                <>
                  <p className="text-lg font-semibold text-on-surface">{t.satisfactionAvg.replace('{avg}', ratingLabel(sat.data.satisfaction.average)).replace('{count}', String(sat.data.satisfaction.count))}</p>
                  <ul className="flex flex-col gap-2">
                    {starShares(sat.data.satisfaction.distribution).map((s) => (
                      <li key={s.star} className="grid grid-cols-[6rem_1fr_9rem] items-center gap-3">
                        <span className="text-on-surface">{t.star.replace('{n}', String(s.star))}</span>
                        <span className="h-3 rounded-sm bg-surface-low" aria-hidden="true">
                          <span className="block h-3 rounded-sm bg-primary" style={{ width: `${s.share}%` }} />
                        </span>
                        <span className="text-right text-on-surface tabular-nums">{t.starLine.replace('{count}', String(s.count)).replace('{share}', String(s.share))}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-on-surface-variant">{t.satisfactionNone}</p>
              )}
              <div>
                <Link href={`/complaints/reports?${new URLSearchParams({ from: res.data.from, to: res.data.to })}`} className={linkBtn}>
                  {t.complaintReport}
                </Link>
              </div>
            </Section>
          ) : null}
          <p className="text-sm text-on-surface-variant">{t.satisfactionMissing}</p>
        </>
      )}
    </div>
  );
}

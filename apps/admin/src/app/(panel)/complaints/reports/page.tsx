import Link from 'next/link';
import { Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage } from '@/lib/api/errors';
import { STATUSES } from '@/lib/complaints/inbox';
import { duration, percent, reportRange } from '@/lib/complaints/tools';
import { canAccess } from '@/lib/nav/menu';
import { todayIstanbul } from '@/lib/pharmacy/shifts';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
type Count = { id: string | null; name: string | null; count: number };
type Stats = {
  from: string;
  to: string;
  total: number;
  byStatus: Record<string, number>;
  byCategory: Count[];
  byUnit: Count[];
  byNeighborhood: Count[];
  resolved: number;
  resolutionHours: { average: number | null; median: number | null };
  slaMetRate: number | null;
  openOverdue: number;
  satisfaction: { count: number; average: number | null; distribution: Record<'1' | '2' | '3' | '4' | '5', number> };
};

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const t = tr.complaints.reports;
const section = 'flex flex-col gap-3 rounded-lg bg-surface-lowest p-5 shadow-sm';

function CountTable({ id, title, rows }: { id: string; title: string; rows: Array<{ name: string; count: number }> }) {
  const max = Math.max(0, ...rows.map((r) => r.count));
  return (
    <section className={section} aria-labelledby={id}>
      <h2 id={id} className="text-xl font-semibold text-on-surface">
        {title}
      </h2>
      {rows.length ? (
        <table className="w-full text-left text-base">
          <thead>
            <tr className="border-b border-outline-variant">
              <th scope="col" className="py-2 font-semibold">
                {t.name}
              </th>
              <th scope="col" className="py-2 text-right font-semibold">
                {t.count}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="border-b border-outline-variant last:border-0">
                <td className="py-2">
                  {r.name}
                  <span aria-hidden="true" className="mt-1 block h-1.5 rounded-r-[3px] bg-tertiary" style={{ width: `${max ? (r.count / max) * 100 : 0}%` }} />
                </td>
                <td className="py-2 pl-4 text-right align-top tabular-nums">{r.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="text-on-surface-variant">{tr.complaints.empty}</p>
      )}
    </section>
  );
}

/** Complaint report (K-047, K-077): scoped like the inbox, no text and no personal data; CSV for Excel. */
export default async function ComplaintReportsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'complaints')) return <Forbidden />;
  const sp = await searchParams;
  const range = reportRange(one(sp.from), one(sp.to), todayIstanbul());
  const res = await adminGet<Stats>('admin/complaint-reports/summary', range);
  const names = (rows: Count[]) => rows.map((r) => ({ name: r.name ?? t.unknown, count: r.count }));
  const csvHref = `/bff/api/admin/complaint-reports/export.csv?from=${range.from}&to=${range.to}`;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
          <p className="mt-2 text-base text-on-surface-variant">{t.lead}</p>
        </div>
        <Link href="/complaints" className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary">
          {tr.complaints.detail.back}
        </Link>
      </div>

      <form method="get" className="flex flex-wrap items-end gap-3">
        <TextField id="r-from" name="from" type="date" label={t.from} defaultValue={range.from} />
        <TextField id="r-to" name="to" type="date" label={t.to} defaultValue={range.to} />
        <Button type="submit" variant="secondary">
          {t.show}
        </Button>
        <div className="flex flex-col gap-1">
          <a href={csvHref} download className="inline-flex min-h-12 items-center rounded-sm bg-primary px-5 font-semibold text-on-primary" aria-describedby="r-csv-hint">
            {t.csv}
          </a>
          <span id="r-csv-hint" className="text-sm text-on-surface-variant">
            {t.csvHint}
          </span>
        </div>
      </form>

      {!res.ok ? (
        <Banner tone="error" role="alert">
          {errorMessage(res.error)}
        </Banner>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              [t.total, String(res.data.total)],
              [t.resolved, String(res.data.resolved)],
              [t.slaMet, percent(res.data.slaMetRate)],
              [t.overdue, String(res.data.openOverdue)],
              [t.avg, duration(res.data.resolutionHours.average)],
              [t.median, duration(res.data.resolutionHours.median)],
              [t.satisfaction, res.data.satisfaction.average === null ? '—' : `${res.data.satisfaction.average.toLocaleString('tr-TR')} / 5`],
              [t.ratings, String(res.data.satisfaction.count)],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-1 rounded-lg bg-surface-lowest p-4 shadow-sm">
                <dt className="text-sm text-on-surface-variant">{k}</dt>
                <dd className="text-2xl font-semibold tabular-nums text-on-surface">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-6 lg:grid-cols-2">
            <CountTable id="r-status" title={t.byStatus} rows={STATUSES.map((s) => ({ name: tr.complaints.status[s], count: res.data.byStatus[s] ?? 0 })).filter((r) => r.count > 0)} />
            <CountTable id="r-category" title={t.byCategory} rows={names(res.data.byCategory)} />
            <CountTable id="r-unit" title={t.byUnit} rows={names(res.data.byUnit)} />
            <CountTable id="r-neighborhood" title={t.byNeighborhood} rows={names(res.data.byNeighborhood)} />
            <CountTable
              id="r-dist"
              title={t.distribution}
              rows={(['5', '4', '3', '2', '1'] as const).map((n) => ({ name: t.stars.replace('{n}', n), count: res.data.satisfaction.distribution[n] ?? 0 }))}
            />
          </div>
        </>
      )}
    </div>
  );
}

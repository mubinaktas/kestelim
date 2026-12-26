import Link from 'next/link';
import { ComplaintMap } from '@/components/complaints/map/ComplaintMap';
import { Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage } from '@/lib/api/errors';
import type { ComplaintMapData } from '@/lib/complaints/map';
import { reportRange } from '@/lib/complaints/tools';
import { canAccess } from '@/lib/nav/menu';
import { addDays, todayIstanbul } from '@/lib/pharmacy/shifts';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const t = tr.complaints.map;
const PRESETS = [7, 30, 90, 365] as const;

/** Complaint map (K-255): scoped like the inbox; the places come without the complaint's text or who wrote it. */
export default async function ComplaintMapPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'complaints')) return <Forbidden />;
  const sp = await searchParams;
  const today = todayIstanbul();
  const range = reportRange(one(sp.from), one(sp.to), today);
  const res = await adminGet<ComplaintMapData>('admin/complaint-reports/map', range);
  const link = 'inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-4 font-semibold text-primary';

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
          <p className="mt-2 text-base text-on-surface-variant">{t.lead}</p>
        </div>
        <Link href="/complaints" className={link}>
          {tr.complaints.detail.back}
        </Link>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <nav aria-label={t.period} className="flex flex-wrap gap-2">
          {PRESETS.map((d) => {
            const from = addDays(today, 1 - d);
            const on = range.to === today && range.from === from;
            return (
              <Link key={d} href={`/complaints/map?from=${from}&to=${today}`} aria-current={on ? 'page' : undefined} className={on ? 'inline-flex min-h-12 items-center rounded-sm bg-primary px-4 font-semibold text-on-primary' : link}>
                {t.days.replace('{n}', String(d))}
              </Link>
            );
          })}
        </nav>
        <form method="get" className="flex flex-wrap items-end gap-3">
          <TextField key={range.from} id="m-from" name="from" type="date" label={tr.complaints.reports.from} defaultValue={range.from} />
          <TextField key={`${range.to}-to`} id="m-to" name="to" type="date" label={tr.complaints.reports.to} defaultValue={range.to} />
          <Button type="submit" variant="secondary">
            {tr.complaints.reports.show}
          </Button>
        </form>
      </div>

      {!res.ok ? (
        <Banner tone="error" role="alert">
          {errorMessage(res.error)}
        </Banner>
      ) : (
        <>
          {res.data.truncated ? <Banner tone="warning">{t.truncated}</Banner> : null}
          <ComplaintMap key={`${res.data.from}${res.data.to}`} data={res.data} />
        </>
      )}
    </div>
  );
}

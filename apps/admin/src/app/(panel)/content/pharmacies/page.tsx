import Link from 'next/link';
import { PasteListForm } from '@/components/pharmacy/PasteListForm';
import { PharmacyForm } from '@/components/pharmacy/PharmacyForm';
import { PharmacyList } from '@/components/pharmacy/PharmacyList';
import { ShiftForm } from '@/components/pharmacy/ShiftForm';
import { ShiftTable } from '@/components/pharmacy/ShiftTable';
import type { AdminPharmacy, AdminShift } from '@/components/pharmacy/types';
import { Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage } from '@/lib/api/errors';
import { canAccess } from '@/lib/nav/menu';
import { addDays, todayIstanbul } from '@/lib/pharmacy/shifts';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const linkClass = 'inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-4 font-semibold text-primary hover:bg-surface-low';

/** Duty pharmacy correction (K-050, K-073): CONTENT_EDITOR, ADMIN, SUPER_ADMIN. */
export default async function PharmaciesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'pharmacies')) return <Forbidden />;
  const t = tr.pharmacy;
  const sp = await searchParams;
  const today = todayIstanbul();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(one(sp.date)) ? one(sp.date) : today;
  const q = one(sp.q);
  const href = (params: Record<string, string>) => `/content/pharmacies?${new URLSearchParams({ date: day, ...(q ? { q } : {}), ...params })}`;

  const [shifts, pharmacies, allActive] = await Promise.all([
    adminGet<AdminShift[]>('admin/pharmacy-shifts', { date: day }),
    adminGet<AdminPharmacy[]>('admin/pharmacies', { q }),
    q ? adminGet<AdminPharmacy[]>('admin/pharmacies') : null,
  ]);
  // The shift form offers every visible pharmacy, not just the ones matching the search.
  const source = allActive ?? pharmacies;
  const options = source.ok ? source.data.filter((p) => p.active) : [];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>

      <section aria-labelledby="shifts" className="flex flex-col gap-4">
        <h2 id="shifts" className="text-2xl font-semibold text-on-surface">
          {t.tabs.shifts}
        </h2>
        <form method="get" className="flex flex-wrap items-end gap-3">
          <TextField id="date" name="date" type="date" label={t.day} defaultValue={day} />
          {q ? <input type="hidden" name="q" value={q} /> : null}
          <Button type="submit" variant="secondary">
            {t.show}
          </Button>
          <Link href={href({ date: addDays(day, -1) })} className={linkClass}>
            {t.prevDay}
          </Link>
          {day !== today ? (
            <Link href={href({ date: today })} className={linkClass}>
              {t.today}
            </Link>
          ) : null}
          <Link href={href({ date: addDays(day, 1) })} className={linkClass}>
            {t.nextDay}
          </Link>
        </form>
        <h3 className="text-lg font-semibold text-on-surface">{t.shiftsFor.replace('{date}', `${day.slice(8, 10)}.${day.slice(5, 7)}.${day.slice(0, 4)}`)}</h3>
        {shifts.ok ? (
          <ShiftTable day={day} shifts={shifts.data} />
        ) : (
          <Banner tone="error" role="alert">
            {errorMessage(shifts.error)}
          </Banner>
        )}
        <details className="rounded-lg border border-outline-variant bg-surface-lowest p-4">
          <summary className="min-h-12 cursor-pointer content-center text-base font-semibold text-primary">{t.paste.open}</summary>
          <div className="mt-3">
            <PasteListForm pharmacies={options} />
          </div>
        </details>
        <details className="rounded-lg border border-outline-variant bg-surface-lowest p-4">
          <summary className="min-h-12 cursor-pointer content-center text-base font-semibold text-primary">{t.addShift}</summary>
          <div className="mt-3 flex flex-col gap-3">
            <p className="text-sm text-on-surface-variant">{t.addShiftHint}</p>
            <ShiftForm day={day} pharmacies={options} />
          </div>
        </details>
      </section>

      <section aria-labelledby="pharmacies" className="flex flex-col gap-4">
        <h2 id="pharmacies" className="text-2xl font-semibold text-on-surface">
          {t.tabs.pharmacies}
        </h2>
        <form method="get" className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="date" value={day} />
          <TextField id="q" name="q" type="search" label={t.search} hint={t.searchHint} defaultValue={q} />
          <Button type="submit" variant="secondary">
            {t.show}
          </Button>
        </form>
        {pharmacies.ok ? (
          <PharmacyList pharmacies={pharmacies.data} />
        ) : (
          <Banner tone="error" role="alert">
            {errorMessage(pharmacies.error)}
          </Banner>
        )}
        <details className="rounded-lg border border-outline-variant bg-surface-lowest p-4">
          <summary className="min-h-12 cursor-pointer content-center text-base font-semibold text-primary">{t.addPharmacy}</summary>
          <div className="mt-3">
            <PharmacyForm />
          </div>
        </details>
      </section>
    </div>
  );
}

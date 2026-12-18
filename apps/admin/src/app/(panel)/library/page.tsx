import { LibraryDesk } from '@/components/library/LibraryDesk';
import { LibraryNav } from '@/components/library/LibraryNav';
import { EmptyState, Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage } from '@/lib/api/errors';
import type { LibraryReservation } from '@/lib/library/desk';
import { canAccess } from '@/lib/nav/menu';
import { todayIstanbul } from '@/lib/pharmacy/shifts';
import { unitContext } from '@/lib/server/appointments';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');

/** Library day list + check-in (K-033, K-078): LIBRARY_STAFF in their units, ADMIN, SUPER_ADMIN. */
export default async function LibraryPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'library')) return <Forbidden />;
  const t = tr.library;
  const sp = await searchParams;
  const { units, unitId, ok } = await unitContext(one(sp.unit));
  if (!unitId) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        {ok ? <EmptyState>{t.noUnits}</EmptyState> : <Banner tone="error" role="alert">{tr.scope.unitsUnavailable}</Banner>}
      </div>
    );
  }
  const today = todayIstanbul();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(one(sp.date)) ? one(sp.date) : today;
  const [list, occ] = await Promise.all([
    adminGet<LibraryReservation[]>(`admin/library/units/${encodeURIComponent(unitId)}/reservations`, { date: day }),
    adminGet<{ totalDesks: number; occupiedDesks: number }>(`library/units/${encodeURIComponent(unitId)}/occupancy`),
  ]);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <LibraryNav current="desk" unitId={unitId} units={units} />
      {occ.ok ? (
        <p className="text-xl font-semibold text-on-surface" aria-live="polite">
          {t.occupancy.replace('{occupied}', String(occ.data.occupiedDesks)).replace('{total}', String(occ.data.totalDesks))}
        </p>
      ) : null}
      <form method="get" className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="unit" value={unitId} />
        <TextField id="lib-day" name="date" type="date" label={t.day} defaultValue={day} />
        <Button type="submit" variant="secondary">
          {t.show}
        </Button>
      </form>
      {list.ok ? (
        <LibraryDesk rows={list.data} isToday={day === today} />
      ) : (
        <Banner tone="error" role="alert">
          {errorMessage(list.error)}
        </Banner>
      )}
    </div>
  );
}

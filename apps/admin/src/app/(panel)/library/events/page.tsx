import { LibraryEventList } from '@/components/library/LibraryEvents';
import { LibraryNav } from '@/components/library/LibraryNav';
import { EmptyState, Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { errorMessage } from '@/lib/api/errors';
import type { LibraryEvent } from '@/lib/library/events';
import { canAccess } from '@/lib/nav/menu';
import { unitContext } from '@/lib/server/appointments';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');

/** Library events with seats + waiting list (K-037, panel K-144): LIBRARY_STAFF in their units, ADMIN, SUPER_ADMIN. */
export default async function LibraryEventsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'library')) return <Forbidden />;
  const t = tr.library;
  const sp = await searchParams;
  const { units, unitId, ok } = await unitContext(one(sp.unit));
  if (!unitId) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        {ok ? <EmptyState>{t.noUnits}</EmptyState> : <Banner tone="error">{tr.scope.unitsUnavailable}</Banner>}
      </div>
    );
  }
  const list = await adminGet<LibraryEvent[]>(`admin/library/units/${encodeURIComponent(unitId)}/events`);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <LibraryNav current="events" unitId={unitId} units={units} />
      <div>
        <h2 className="text-2xl font-semibold text-on-surface">{t.events.title}</h2>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.events.lead}</p>
      </div>
      {list.ok ? (
        <LibraryEventList unitId={unitId} events={list.data} />
      ) : (
        <Banner tone="error" role="alert">
          {errorMessage(list.error)}
        </Banner>
      )}
    </div>
  );
}

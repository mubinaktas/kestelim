import Link from 'next/link';
import { LibraryEventDetail } from '@/components/library/LibraryEvents';
import { LibraryNav } from '@/components/library/LibraryNav';
import { EmptyState, Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { errorMessage } from '@/lib/api/errors';
import type { EventRegistration, LibraryEventDetailView } from '@/lib/library/events';
import { canAccess } from '@/lib/nav/menu';
import { unitContext } from '@/lib/server/appointments';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');

/**
 * One library event (panel K-144, K-162): read by id from `GET /admin/library/events/{id}` (API K-117), so events
 * older than the list's 30 days open too; the library tabs follow the event's own unit. Attendees come from
 * `/registrations` (same permission). Another library's event is 404 → "not found".
 */
export default async function LibraryEventPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'library')) return <Forbidden />;
  const t = tr.library;
  const { id } = await params;
  const sp = await searchParams;
  const [ev, regs] = await Promise.all([adminGet<LibraryEventDetailView>(`admin/library/events/${encodeURIComponent(id)}`), adminGet<EventRegistration[]>(`admin/library/events/${encodeURIComponent(id)}/registrations`)]);
  const { units, unitId, ok } = await unitContext(ev.ok ? ev.data.unitId : one(sp.unit));
  if (!unitId) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        {ok ? <EmptyState>{t.noUnits}</EmptyState> : <Banner tone="error">{tr.scope.unitsUnavailable}</Banner>}
      </div>
    );
  }
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <LibraryNav current="events" unitId={unitId} units={units} />
      <div>
        <Link href={`/library/events?unit=${encodeURIComponent(unitId)}`} className="inline-flex min-h-12 items-center font-semibold text-primary underline">
          {t.events.back}
        </Link>
      </div>
      {!ev.ok ? (
        ev.status === 404 ? (
          <EmptyState>{t.events.notFound}</EmptyState>
        ) : (
          <Banner tone="error" role="alert">
            {errorMessage(ev.error)}
          </Banner>
        )
      ) : !regs.ok ? (
        <Banner tone="error" role="alert">
          {errorMessage(regs.error)}
        </Banner>
      ) : (
        <LibraryEventDetail event={ev.data} regs={regs.data} />
      )}
    </div>
  );
}

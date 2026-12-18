import { LibraryNav } from '@/components/library/LibraryNav';
import { ResourceManager, type Resource } from '@/components/library/ResourceManager';
import { EmptyState, Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { errorMessage } from '@/lib/api/errors';
import { canAccess } from '@/lib/nav/menu';
import { unitContext } from '@/lib/server/appointments';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;

/** Rooms and desks (K-033, K-078). */
export default async function LibraryResourcesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'library')) return <Forbidden />;
  const t = tr.library;
  const u = (await searchParams).unit;
  const { units, unitId, ok } = await unitContext(typeof u === 'string' ? u : '');
  if (!unitId) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        {ok ? <EmptyState>{t.noUnits}</EmptyState> : <Banner tone="error" role="alert">{tr.scope.unitsUnavailable}</Banner>}
      </div>
    );
  }
  const res = await adminGet<Resource[]>(`admin/library/units/${encodeURIComponent(unitId)}/resources`);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <LibraryNav current="resources" unitId={unitId} units={units} />
      <p className="text-base text-on-surface-variant">{t.resources.lead}</p>
      {res.ok ? (
        <ResourceManager key={unitId} unitId={unitId} resources={res.data} />
      ) : (
        <Banner tone="error" role="alert">
          {errorMessage(res.error)}
        </Banner>
      )}
    </div>
  );
}

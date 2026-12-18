import { LibraryNav } from '@/components/library/LibraryNav';
import { RulesForm } from '@/components/library/RulesForm';
import { EmptyState, Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { errorMessage } from '@/lib/api/errors';
import type { LibraryRules } from '@/lib/library/desk';
import { canAccess } from '@/lib/nav/menu';
import { unitContext } from '@/lib/server/appointments';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;

/** Library rules (K-033, K-078). */
export default async function LibraryRulesPage({ searchParams }: { searchParams: Promise<Search> }) {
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
  const res = await adminGet<LibraryRules>(`admin/library/units/${encodeURIComponent(unitId)}/rules`);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <LibraryNav current="rules" unitId={unitId} units={units} />
      <p className="text-base text-on-surface-variant">{t.rules.lead}</p>
      {res.ok ? (
        <section className="rounded-lg bg-surface-lowest p-5 shadow-sm">
          <RulesForm key={unitId} unitId={unitId} rules={res.data} />
        </section>
      ) : (
        <Banner tone="error" role="alert">
          {errorMessage(res.error)}
        </Banner>
      )}
    </div>
  );
}

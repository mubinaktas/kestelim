import { SelectField } from '@/components/content/kit';
import { WasteManager } from '@/components/content/WasteManager';
import { Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { errorMessage } from '@/lib/api/errors';
import type { NeighborhoodOption, WasteException, WasteSchedule } from '@/lib/content/types';
import { canAccess } from '@/lib/nav/menu';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');

/** Waste collection days + one-day exceptions (K-085, K-142): CONTENT_EDITOR, ADMIN, SUPER_ADMIN. */
export default async function WastePage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'waste')) return <Forbidden />;
  const t = tr.content.waste;
  const sp = await searchParams;
  const hoods = await adminGet<NeighborhoodOption[]>('admin/neighborhoods');
  const neighborhoods = hoods.ok ? hoods.data.map((n) => ({ id: n.id, name: n.name })) : [];
  const hoodId = neighborhoods.some((n) => n.id === one(sp.neighborhoodId)) ? one(sp.neighborhoodId) : '';
  const [schedules, exceptions] = await Promise.all([adminGet<WasteSchedule[]>('admin/waste-schedules', { neighborhoodId: hoodId }), adminGet<WasteException[]>('admin/waste-exceptions')]);
  const shownExceptions = exceptions.ok ? exceptions.data.filter((x) => !hoodId || !x.neighborhood || x.neighborhood.id === hoodId) : [];
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>
      <form method="get" className="flex flex-wrap items-end gap-3">
        <SelectField id="neighborhoodId" name="neighborhoodId" label={t.filterHood} defaultValue={hoodId}>
          <option value="">{t.all}</option>
          {neighborhoods.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </SelectField>
        <Button type="submit" variant="secondary">
          {t.show}
        </Button>
      </form>
      {schedules.ok && exceptions.ok ? (
        <WasteManager schedules={schedules.data} exceptions={shownExceptions} neighborhoods={neighborhoods} hoodId={hoodId} />
      ) : (
        <Banner tone="error" role="alert">
          {errorMessage(schedules.ok ? (exceptions.ok ? null : exceptions.error) : schedules.error)}
        </Banner>
      )}
    </div>
  );
}

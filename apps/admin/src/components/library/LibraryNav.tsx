import Link from 'next/link';
import { tr } from '@/messages/tr';

const t = tr.library;

/** Tabs + unit picker shared by the library pages; the unit stays in the address bar. */
export function LibraryNav({ current, unitId, units }: { current: 'desk' | 'events' | 'resources' | 'rules'; unitId: string; units: Array<{ id: string; name: string }> }) {
  const href = { desk: '/library', events: '/library/events', resources: '/library/resources', rules: '/library/rules' } as const;
  const cls = (on: boolean) => `inline-flex min-h-12 items-center rounded-sm px-4 font-semibold ${on ? 'bg-primary text-on-primary' : 'border border-outline bg-surface-lowest text-primary'}`;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 text-base text-on-surface-variant">{t.lead}</p>
      </div>
      <nav aria-label={t.title} className="flex flex-wrap gap-2">
        {(['desk', 'events', 'resources', 'rules'] as const).map((k) => (
          <Link key={k} href={`${href[k]}?unit=${encodeURIComponent(unitId)}`} className={cls(current === k)} aria-current={current === k ? 'page' : undefined}>
            {t.tabs[k]}
          </Link>
        ))}
      </nav>
      {units.length > 1 ? (
        <form method="get" className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="lib-unit" className="text-sm font-semibold text-on-surface">
              {t.unit}
            </label>
            <select id="lib-unit" name="unit" defaultValue={unitId} className="min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface">
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary">
            {t.show}
          </button>
        </form>
      ) : null}
    </div>
  );
}

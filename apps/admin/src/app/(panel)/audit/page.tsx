import Link from 'next/link';
import { EmptyState, Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { FilterBox } from '@/components/ui/FilterBox';
import { TextField } from '@/components/ui/TextField';
import { errorMessage } from '@/lib/api/errors';
import { ACTION_LABELS, actionLabel, ENTITY_LABELS, entityLabel, options } from '@/lib/audit/labels';
import { formatDateTime, istanbulDayBound } from '@/lib/format';
import { canAccess } from '@/lib/nav/menu';
import { adminGet, requireMe } from '@/lib/server/me';
import type { StaffRow } from '@/lib/staff/rules';
import { tr } from '@/messages/tr';

/** Row of `audit_logs` as returned by GET /admin/audit-logs (append-only, newest first). */
type AuditRow = {
  id: string;
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  diff: unknown;
  ip: string | null;
  createdAt: string;
};

const PAGE_SIZE = 50;
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');

export default async function AuditPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'audit')) return <Forbidden />;
  const t = tr.audit;
  const sp = await searchParams;
  const filters = { action: one(sp.action), entity: one(sp.entity), entityId: one(sp.entityId), actorId: one(sp.actorId), from: one(sp.from), to: one(sp.to) };
  const before = one(sp.before);

  const [res, staffRes] = await Promise.all([
    adminGet<{ items: AuditRow[]; nextBefore: string | null }>('admin/audit-logs', {
      action: filters.action,
      entity: filters.entity,
      entityId: filters.entityId,
      actorId: filters.actorId,
      from: istanbulDayBound(filters.from, 'start'),
      to: istanbulDayBound(filters.to, 'end'),
      before,
      limit: PAGE_SIZE,
    }),
    adminGet<StaffRow[]>('admin/staff'),
  ]);
  const staff = staffRes.ok ? staffRes.data : [];
  const actorName = (id: string | null) => {
    if (!id) return t.system;
    const s = staff.find((x) => x.id === id);
    return s ? (s.fullName ?? s.email ?? id) : t.unknownActor;
  };
  const query = (extra: Record<string, string>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, ...extra })) if (v) q.set(k, v);
    const s = q.toString();
    return s ? `/audit?${s}` : '/audit';
  };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-2xl text-base text-on-surface-variant">{t.lead}</p>
      </div>

      <form method="get" action="/audit" aria-label={t.filters} className="rounded-lg border border-outline-variant bg-surface-lowest px-5 py-2 sm:py-5">
        <FilterBox active={Object.values(filters).filter(Boolean).length} className="grid gap-4 max-sm:pb-3 sm:grid-cols-2 lg:grid-cols-3">
          <Choice id="actorId" label={t.actor} any={t.anyActor} value={filters.actorId} options={staff.map((x) => [x.id, x.fullName ?? x.email ?? x.id])} />
          <Choice id="action" label={t.action} any={t.anyAction} value={filters.action} options={options(ACTION_LABELS, filters.action)} />
          <Choice id="entity" label={t.entity} any={t.anyEntity} value={filters.entity} options={options(ENTITY_LABELS, filters.entity)} />
          <TextField id="entityId" name="entityId" label={t.entityId} defaultValue={filters.entityId} />
          <TextField id="from" name="from" type="date" label={t.from} defaultValue={filters.from} />
          <TextField id="to" name="to" type="date" label={t.to} defaultValue={filters.to} />
          <div className="flex flex-wrap items-end gap-3 sm:col-span-2 lg:col-span-3">
            <Button type="submit">{t.apply}</Button>
            <Link href="/audit" className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary hover:bg-surface-low">
              {t.clear}
            </Link>
          </div>
        </FilterBox>
      </form>

      {!res.ok ? (
        <Banner tone="error" role="alert">
          {errorMessage(res.error)}
        </Banner>
      ) : res.data.items.length === 0 ? (
        <EmptyState>{t.empty}</EmptyState>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-outline-variant bg-surface-lowest">
            <table className="w-full min-w-[60rem] text-left text-sm">
              <caption className="sr-only">{t.title}</caption>
              <thead className="bg-surface-low text-on-surface-variant">
                <tr>
                  {Object.values(t.table).map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {res.data.items.map((r) => (
                  <tr key={r.id} className="align-top text-on-surface">
                    <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(r.createdAt)}</td>
                    <td className="px-4 py-3">{actorName(r.actorId)}</td>
                    <td className="px-4 py-3 font-semibold">{actionLabel(r.action)}</td>
                    <td className="px-4 py-3">
                      {entityLabel(r.entity)}
                      {r.entityId ? <span className="block font-mono text-xs break-all text-on-surface-variant">{r.entityId}</span> : null}
                    </td>
                    <td className="px-4 py-3">
                      {r.diff && Object.keys(r.diff as object).length ? (
                        <details>
                          <summary className="cursor-pointer font-semibold text-primary">{t.showDiff}</summary>
                          <pre className="mt-2 max-w-md overflow-x-auto rounded-sm bg-surface-low p-2 text-xs">{JSON.stringify(r.diff, null, 2)}</pre>
                        </details>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{r.ip ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav aria-label={t.title} className="flex flex-wrap gap-3">
            {before ? (
              <Link href={query({})} className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary">
                {t.newest}
              </Link>
            ) : null}
            {res.data.nextBefore ? (
              <Link
                href={query({ before: res.data.nextBefore })}
                className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary"
              >
                {t.older}
              </Link>
            ) : null}
          </nav>
        </>
      )}
    </div>
  );
}

function Choice({ id, label, any, value, options }: { id: string; label: string; any: string; value: string; options: [code: string, label: string][] }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-on-surface">
        {label}
      </label>
      <select id={id} name={id} defaultValue={value} className="min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface">
        <option value="">{any}</option>
        {options.map(([code, text]) => (
          <option key={code} value={code}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

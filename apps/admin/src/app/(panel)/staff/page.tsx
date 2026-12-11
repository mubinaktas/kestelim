import Link from 'next/link';
import { EmptyState, Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Icon } from '@/components/ui/Icon';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { errorMessage } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';
import { canAccess } from '@/lib/nav/menu';
import { adminGet, requireMe } from '@/lib/server/me';
import { loadUnits } from '@/lib/server/units';
import { needsUnits, staffBadges, type StaffRow } from '@/lib/staff/rules';
import { tr } from '@/messages/tr';

export default async function StaffPage() {
  const me = await requireMe();
  if (!canAccess(me.role, 'staff')) return <Forbidden />;
  const t = tr.staff;
  const [res, { units }] = await Promise.all([adminGet<StaffRow[]>('admin/staff'), loadUnits()]);
  const unitName = new Map(units.map((u) => [u.id, u.name]));

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
          <p className="mt-2 max-w-2xl text-base text-on-surface-variant">{t.lead}</p>
        </div>
        <Link href="/staff/new" className="inline-flex min-h-12 items-center gap-2 rounded-sm bg-primary px-5 font-semibold text-on-primary hover:brightness-110">
          <Icon name="user" className="size-5" />
          {t.add}
        </Link>
      </div>

      {!res.ok ? (
        <Banner tone="error" role="alert">
          {errorMessage(res.error)}
        </Banner>
      ) : res.data.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-outline-variant bg-surface-lowest">
          <table className="w-full min-w-[56rem] text-left text-sm">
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
              {res.data.map((s) => {
                const unitNames = s.unitIds.map((id) => unitName.get(id) ?? id);
                return (
                  <tr key={s.id} className="align-top text-on-surface">
                    <th scope="row" className="px-4 py-3 font-semibold">
                      <Link href={`/staff/${s.id}`} className="text-primary underline underline-offset-4">
                        {s.fullName ?? s.email ?? s.id}
                      </Link>
                      {s.id === me.id ? <span className="ml-1 font-normal text-on-surface-variant">{t.you}</span> : null}
                    </th>
                    <td className="px-4 py-3 break-all">{s.email ?? '—'}</td>
                    <td className="px-4 py-3">{tr.roles[s.role] ?? s.role}</td>
                    <td className="px-4 py-3">{needsUnits(s.role) ? (unitNames.length ? unitNames.join(', ') : t.noUnit) : t.allUnits}</td>
                    <td className="px-4 py-3">
                      <span className="flex flex-wrap gap-1">
                        {staffBadges(s).map((b) => (
                          <StatusBadge key={b.key} tone={b.tone}>
                            {t.badges[b.key]}
                          </StatusBadge>
                        ))}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{s.lastLoginAt ? formatDateTime(s.lastLoginAt) : t.never}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { PanelShell } from '@/components/shell/PanelShell';
import { canAccess, isUnitScoped, menuFor } from '@/lib/nav/menu';
import { adminGet, requireMe, type StaffMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type UnitRow = { id: string; name: string };

/** Unit names for the scope box. Only roles allowed on `GET /admin/units` ask; failure is shown, not fatal. */
async function scopeFor(me: StaffMe): Promise<{ title: string; lines: string[] }> {
  if (!isUnitScoped(me.role)) return { title: tr.scope.allUnits, lines: [] };
  if (!me.unitIds.length) return { title: tr.scope.yourUnits, lines: [tr.scope.noUnits] };
  if (me.role === 'CONTENT_EDITOR') return { title: tr.scope.yourUnits, lines: [] };
  const res = await adminGet<UnitRow[]>('admin/units');
  if (!res.ok || !Array.isArray(res.data)) return { title: tr.scope.yourUnits, lines: [tr.scope.unitsUnavailable] };
  const names = res.data.filter((u) => me.unitIds.includes(u.id)).map((u) => u.name);
  return { title: tr.scope.yourUnits, lines: names.length ? names : [tr.scope.unitsUnavailable] };
}

/** Signed-in area: role-based menu + unit scope (K-071). A temporary password must be changed first (K-030). */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const me = await requireMe();
  if (me.mustChangePassword) redirect('/change-password');

  const items = menuFor(me.role).map((m) => ({ key: m.key, href: m.href, group: m.group, icon: m.icon, label: tr.nav.items[m.key] }));
  return (
    <PanelShell items={items} userName={me.fullName ?? me.email} roleLabel={tr.roles[me.role] ?? me.role} scope={await scopeFor(me)} findComplaints={canAccess(me.role, 'complaints')}>
      {children}
    </PanelShell>
  );
}

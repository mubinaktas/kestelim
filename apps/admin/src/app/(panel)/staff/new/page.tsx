import Link from 'next/link';
import { Forbidden, PartialDataNotice } from '@/components/shell/States';
import { StaffForm } from '@/components/staff/StaffForm';
import { canAccess } from '@/lib/nav/menu';
import { requireMe } from '@/lib/server/me';
import { loadUnits } from '@/lib/server/units';
import { assignableRoles } from '@/lib/staff/rules';
import { tr } from '@/messages/tr';

export default async function NewStaffPage() {
  const me = await requireMe();
  if (!canAccess(me.role, 'staff')) return <Forbidden />;
  const { units, ok } = await loadUnits();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link href="/staff" className="text-sm font-semibold text-primary underline underline-offset-4">
        {tr.staff.form.back}
      </Link>
      <h1 className="text-3xl font-semibold text-on-surface">{tr.staff.form.newTitle}</h1>
      <PartialDataNotice show={!ok} />
      <StaffForm mode="new" roles={assignableRoles(me.role)} units={units} />
    </div>
  );
}

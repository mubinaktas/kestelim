import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Forbidden, PartialDataNotice } from '@/components/shell/States';
import { StaffActions } from '@/components/staff/StaffActions';
import { StaffForm } from '@/components/staff/StaffForm';
import { Banner } from '@/components/ui/Banner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { errorMessage } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';
import { canAccess } from '@/lib/nav/menu';
import { adminGet, requireMe } from '@/lib/server/me';
import { loadUnits } from '@/lib/server/units';
import { assignableRoles, canManage, staffBadges, type StaffRow } from '@/lib/staff/rules';
import { tr } from '@/messages/tr';

export default async function StaffDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'staff')) return <Forbidden />;
  const { id } = await params;
  const t = tr.staff;
  // The API has no single-staff GET; the list is small (tens of people).
  const [res, { units, ok: unitsOk }] = await Promise.all([adminGet<StaffRow[]>('admin/staff'), loadUnits()]);
  if (!res.ok) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <Link href="/staff" className="text-sm font-semibold text-primary underline underline-offset-4">
          {t.form.back}
        </Link>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <Banner tone="error" role="alert">
          {errorMessage(res.error)}
        </Banner>
      </div>
    );
  }
  const staff = res.data.find((s) => s.id === id);
  if (!staff) notFound();

  const self = staff.id === me.id;
  const editable = canManage(me.role, me.id, staff);
  const reason = self ? t.form.self : editable ? undefined : t.form.readOnly;
  const name = staff.fullName ?? staff.email ?? staff.id;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link href="/staff" className="text-sm font-semibold text-primary underline underline-offset-4">
        {t.form.back}
      </Link>
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.form.editTitle.replace('{name}', name)}</h1>
        <p className="mt-2 text-base break-all text-on-surface-variant">{staff.email}</p>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-on-surface-variant">
          {staffBadges(staff).map((b) => (
            <StatusBadge key={b.key} tone={b.tone}>
              {t.badges[b.key]}
            </StatusBadge>
          ))}
          <span>
            {t.table.lastLogin}: {staff.lastLoginAt ? formatDateTime(staff.lastLoginAt) : t.never}
          </span>
        </p>
      </div>

      <PartialDataNotice show={!unitsOk} />
      <StaffForm mode="edit" roles={assignableRoles(me.role)} units={units} staff={staff} editable={editable} reason={reason} />

      {editable ? (
        <section aria-labelledby="actions" className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-lowest p-6">
          <h2 id="actions" className="text-xl font-semibold text-on-surface">
            {t.actions.title}
          </h2>
          <StaffActions userId={staff.id} locked={staff.locked} />
        </section>
      ) : null}

      <Link href={`/audit?actorId=${encodeURIComponent(staff.id)}`} className="text-sm font-semibold text-primary underline underline-offset-4">
        {t.actions.auditLink}
      </Link>
    </div>
  );
}

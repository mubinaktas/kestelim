import Link from 'next/link';
import { DeskBoard } from '@/components/appointments/DeskBoard';
import { EmptyState, Forbidden, PartialDataNotice } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import type { DeskAppointment } from '@/lib/appointments/desk';
import { errorMessage } from '@/lib/api/errors';
import { canAccess, canManageAppointments } from '@/lib/nav/menu';
import { todayIstanbul } from '@/lib/pharmacy/shifts';
import { loadServices, unitContext } from '@/lib/server/appointments';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const selectClass = 'min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';

/** Daily front-desk list (K-031, K-032, K-074): STAFF, UNIT_MANAGER, ADMIN, SUPER_ADMIN within their units. */
export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'appointments')) return <Forbidden />;
  const t = tr.appointments;
  const sp = await searchParams;
  const today = todayIstanbul();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(one(sp.date)) ? one(sp.date) : today;
  const { units, unitId, ok } = await unitContext(one(sp.unit));

  if (!unitId) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        {ok ? <EmptyState>{t.noUnits}</EmptyState> : <Banner tone="error" role="alert">{tr.scope.unitsUnavailable}</Banner>}
        {canManageAppointments(me.role) ? (
          <div>
            <Link href="/appointments/manage" className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary">
              {t.manage.link}
            </Link>
          </div>
        ) : null}
      </div>
    );
  }

  const serviceId = one(sp.service);
  const [{ services, ok: servicesOk }, list] = await Promise.all([
    loadServices(unitId),
    adminGet<DeskAppointment[]>(`admin/units/${encodeURIComponent(unitId)}/appointments`, { date: day, serviceId }),
  ]);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
          <p className="mt-2 text-base text-on-surface-variant">{t.lead}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {canManageAppointments(me.role) ? (
            <Link
              href={`/appointments/manage?unit=${encodeURIComponent(unitId)}`}
              className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary"
            >
              {t.manage.link}
            </Link>
          ) : null}
          <Link
            href={`/appointments/phone?unit=${encodeURIComponent(unitId)}`}
            className="inline-flex min-h-12 items-center rounded-sm bg-primary px-5 font-semibold text-on-primary hover:brightness-110"
          >
            {t.phoneBooking}
          </Link>
        </div>
      </div>
      <PartialDataNotice show={!servicesOk} />

      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="unit" className="text-sm font-semibold text-on-surface">
            {t.unit}
          </label>
          <select id="unit" name="unit" defaultValue={unitId} className={selectClass}>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="service" className="text-sm font-semibold text-on-surface">
            {t.service}
          </label>
          <select id="service" name="service" defaultValue={serviceId} className={selectClass}>
            <option value="">{t.allServices}</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <TextField id="date" name="date" type="date" label={t.day} defaultValue={day} />
        <Button type="submit" variant="secondary">
          {t.show}
        </Button>
      </form>

      {list.ok ? (
        <DeskBoard rows={list.data} isToday={day === today} />
      ) : (
        <Banner tone="error" role="alert">
          {errorMessage(list.error)}
        </Banner>
      )}
    </div>
  );
}

import Link from 'next/link';
import { ClosureForm } from '@/components/appointments/manage/ClosureForm';
import { ClosureList } from '@/components/appointments/manage/ClosureList';
import { ServiceForm } from '@/components/appointments/manage/ServiceForm';
import { UnitForm } from '@/components/appointments/manage/UnitForm';
import { EmptyState, Forbidden, PartialDataNotice } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { canEditUnits, canManageAppointments } from '@/lib/nav/menu';
import { todayIstanbul } from '@/lib/pharmacy/shifts';
import { loadClosures, loadServices, loadUnitDetails } from '@/lib/server/appointments';
import { requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const selectClass = 'min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';
const section = 'flex flex-col gap-4 rounded-lg bg-surface-lowest p-5 shadow-sm';

/** Appointment set-up (K-031, K-032, K-075): units (admins), services, closures. UNIT_MANAGER, ADMIN, SUPER_ADMIN. */
export default async function ManageAppointmentsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canManageAppointments(me.role)) return <Forbidden />;
  const t = tr.appointments.manage;
  const sp = await searchParams;
  const { units, ok } = await loadUnitDetails();
  const unit = units.find((u) => u.id === one(sp.unit)) ?? units[0] ?? null;
  const admin = canEditUnits(me.role);
  const [{ services, ok: servicesOk }, { closures, ok: closuresOk }] = await Promise.all([unit ? loadServices(unit.id) : { services: [], ok: true }, unit ? loadClosures(unit.id) : { closures: [], ok: true }]);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
          <p className="mt-2 text-base text-on-surface-variant">{t.lead}</p>
        </div>
        <Link
          href={unit ? `/appointments?unit=${encodeURIComponent(unit.id)}` : '/appointments'}
          className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary"
        >
          {t.backToDesk}
        </Link>
      </div>

      {!ok ? <Banner tone="error" role="alert">{tr.scope.unitsUnavailable}</Banner> : null}
      <PartialDataNotice show={!servicesOk} />

      {unit ? (
        <form method="get" className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="unit" className="text-sm font-semibold text-on-surface">
              {tr.appointments.unit}
            </label>
            <select id="unit" name="unit" defaultValue={unit.id} className={selectClass}>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" variant="secondary">
            {tr.appointments.show}
          </Button>
        </form>
      ) : ok ? (
        <EmptyState>{tr.appointments.noUnits}</EmptyState>
      ) : null}

      {unit ? (
        <>
          <section className={section} aria-labelledby="unit-info">
            <h2 id="unit-info" className="text-xl font-semibold text-on-surface">
              {admin ? t.unitForm.editTitle : t.unitInfo}
            </h2>
            {unit.active === false ? <Banner tone="warning">{t.unitInactive}</Banner> : null}
            {admin ? (
              <UnitForm key={unit.id} unit={unit} />
            ) : (
              <>
                <dl className="grid gap-2 text-base sm:grid-cols-[12rem_1fr]">
                  <dt className="font-semibold text-on-surface">{t.unitForm.address}</dt>
                  <dd className="text-on-surface-variant">{unit.address || '—'}</dd>
                  <dt className="font-semibold text-on-surface">{t.unitForm.phone}</dt>
                  <dd className="text-on-surface-variant">{unit.phone || '—'}</dd>
                  <dt className="font-semibold text-on-surface">{t.unitForm.source}</dt>
                  <dd className="text-on-surface-variant">{unit.source || '—'}</dd>
                </dl>
                <p className="text-sm text-on-surface-variant">{t.unitReadOnly}</p>
              </>
            )}
          </section>

          <section className={section} aria-labelledby="services">
            <h2 id="services" className="text-xl font-semibold text-on-surface">
              {t.services}
            </h2>
            {services.length ? (
              <ul className="flex flex-col divide-y divide-outline-variant">
                {services.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="flex flex-col gap-1">
                      <span className="text-base font-semibold text-on-surface">{s.name}</span>
                      <span className="text-sm text-on-surface-variant">
                        {t.serviceMeta.replace('{minutes}', String(s.durationMinutes)).replace('{templates}', String(s.templates.length))}
                      </span>
                      <span className="flex flex-wrap gap-2">
                        {!s.active ? <StatusBadge tone="neutral">{t.inactive}</StatusBadge> : null}
                        {!s.requiresAppointment ? <StatusBadge tone="info">{t.noAppointment}</StatusBadge> : null}
                        {s.active && s.requiresAppointment && !s.templates.length ? <StatusBadge tone="warning">{t.noTemplates}</StatusBadge> : null}
                      </span>
                    </div>
                    <Link
                      href={`/appointments/manage/services/${encodeURIComponent(s.id)}?unit=${encodeURIComponent(unit.id)}`}
                      className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary"
                      aria-label={`${t.open}: ${s.name}`}
                    >
                      {t.open}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-on-surface-variant">{t.noServices}</p>
            )}
            <details className="rounded-md border border-outline-variant p-4">
              <summary className="min-h-12 cursor-pointer content-center text-base font-semibold text-primary">{t.serviceForm.newTitle}</summary>
              <div className="pt-4">
                <ServiceForm key={unit.id} unitId={unit.id} />
              </div>
            </details>
          </section>

          <section className={section} aria-labelledby="closure">
            <h2 id="closure" className="text-xl font-semibold text-on-surface">
              {t.closure.title}
            </h2>
            <p className="text-base text-on-surface-variant">{t.closure.lead}</p>
            <ClosureForm key={unit.id} unitId={unit.id} services={services.map((s) => ({ id: s.id, name: s.name }))} today={todayIstanbul()} />
            <ClosureList closures={closures} ok={closuresOk} services={services.map((s) => ({ id: s.id, name: s.name }))} />
          </section>
        </>
      ) : null}

      {admin ? (
        <section className={section} aria-labelledby="new-unit">
          <h2 id="new-unit" className="text-xl font-semibold text-on-surface">
            {t.unitForm.newTitle}
          </h2>
          <UnitForm />
        </section>
      ) : null}
    </div>
  );
}

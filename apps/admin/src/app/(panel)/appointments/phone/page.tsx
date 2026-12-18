import Link from 'next/link';
import { PhoneBookingForm, type Slot } from '@/components/appointments/PhoneBookingForm';
import { EmptyState, Forbidden, PartialDataNotice } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { errorMessage } from '@/lib/api/errors';
import { canAccess } from '@/lib/nav/menu';
import { todayIstanbul } from '@/lib/pharmacy/shifts';
import { callApi } from '@/lib/server/api';
import { loadServices, unitContext } from '@/lib/server/appointments';
import { requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const selectClass = 'min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';

/** Booking for a citizen who calls or comes to the desk (CLAUDE.md §9, K-032). */
export default async function PhoneBookingPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canAccess(me.role, 'appointments')) return <Forbidden />;
  const t = tr.appointments;
  const sp = await searchParams;
  const { units, unitId, ok } = await unitContext(one(sp.unit));
  if (!unitId) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <h1 className="text-3xl font-semibold text-on-surface">{t.phone.title}</h1>
        {ok ? <EmptyState>{t.noUnits}</EmptyState> : <Banner tone="error" role="alert">{tr.scope.unitsUnavailable}</Banner>}
      </div>
    );
  }

  const loaded = await loadServices(unitId);
  const services = loaded.services.filter((s) => s.active && s.requiresAppointment);
  const service = services.find((s) => s.id === one(sp.service)) ?? services[0];
  const today = todayIstanbul();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(one(sp.date)) && one(sp.date) >= today ? one(sp.date) : today;
  // Public catalogue endpoint (same slots the app shows), Istanbul dates.
  const slots = service ? await callApi<Slot[]>(`services/${encodeURIComponent(service.id)}/slots`, { query: { from: day, to: day } }) : null;
  const listHref = `/appointments?unit=${encodeURIComponent(unitId)}`;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link href={listHref} className="text-sm font-semibold text-primary underline underline-offset-4">
        {t.phone.back}
      </Link>
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.phone.title}</h1>
        <p className="mt-2 text-base text-on-surface-variant">{t.phone.lead}</p>
      </div>

      <PartialDataNotice show={!loaded.ok} />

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
            {t.phone.pickService}
          </label>
          <select id="service" name="service" defaultValue={service?.id} className={selectClass}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <TextField id="date" name="date" type="date" label={t.phone.pickDay} defaultValue={day} min={today} />
        <Button type="submit" variant="secondary">
          {t.show}
        </Button>
      </form>

      {service?.requiredDocuments.length ? (
        <Banner tone="info" title={service.name}>
          <ul className="list-disc pl-5">
            {service.requiredDocuments.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </Banner>
      ) : null}

      {!service ? (
        <EmptyState>{t.phone.noSlots}</EmptyState>
      ) : slots && !slots.ok ? (
        <Banner tone="error" role="alert">
          {errorMessage(slots.error)}
        </Banner>
      ) : (
        <PhoneBookingForm key={`${service.id}-${day}`} slots={slots?.ok ? slots.data : []} listHref={listHref} />
      )}
    </div>
  );
}

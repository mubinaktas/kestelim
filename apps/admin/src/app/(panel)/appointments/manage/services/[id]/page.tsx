import Link from 'next/link';
import { GenerateSlots } from '@/components/appointments/manage/GenerateSlots';
import { ServiceForm } from '@/components/appointments/manage/ServiceForm';
import { TemplateEditor } from '@/components/appointments/manage/TemplateEditor';
import { Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { canManageAppointments } from '@/lib/nav/menu';
import { todayIstanbul } from '@/lib/pharmacy/shifts';
import { loadServices, unitContext } from '@/lib/server/appointments';
import { requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim() : '');
const section = 'flex flex-col gap-4 rounded-lg bg-surface-lowest p-5 shadow-sm';

/**
 * One service: details + booking rules, weekly plan, opening slots (K-031, K-075). The API has no single-service
 * admin GET, so the unit's list is read and filtered (a unit has a handful of services).
 */
export default async function ServicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const me = await requireMe();
  if (!canManageAppointments(me.role)) return <Forbidden />;
  const t = tr.appointments.manage;
  const { id } = await params;
  const sp = await searchParams;
  const { unitId, units } = await unitContext(one(sp.unit));
  const service = unitId ? (await loadServices(unitId)).find((s) => s.id === id) : undefined;
  const back = unitId ? `/appointments/manage?unit=${encodeURIComponent(unitId)}` : '/appointments/manage';
  const backLink = (
    <Link href={back} className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary">
      {t.backToServices}
    </Link>
  );

  if (!service) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <Banner tone="error">{t.serviceNotFound}</Banner>
        <div>{backLink}</div>
      </div>
    );
  }
  const unitName = units.find((u) => u.id === unitId)?.name ?? '';

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-base text-on-surface-variant">{unitName}</p>
          <h1 className="text-3xl font-semibold text-on-surface">{service.name}</h1>
        </div>
        {backLink}
      </div>

      <section className={section} aria-labelledby="svc-info">
        <h2 id="svc-info" className="text-xl font-semibold text-on-surface">
          {t.serviceForm.editTitle}
        </h2>
        <ServiceForm unitId={service.unitId} service={service} />
      </section>

      <section className={section} aria-labelledby="svc-plan">
        <h2 id="svc-plan" className="text-xl font-semibold text-on-surface">
          {t.templates.title}
        </h2>
        <p className="text-base text-on-surface-variant">{t.templates.lead}</p>
        <TemplateEditor serviceId={service.id} templates={service.templates} today={todayIstanbul()} />
      </section>

      <section className={section} aria-labelledby="svc-generate">
        <h2 id="svc-generate" className="text-xl font-semibold text-on-surface">
          {t.generate.title}
        </h2>
        <p className="text-base text-on-surface-variant">{t.generate.lead}</p>
        <GenerateSlots serviceId={service.id} />
      </section>
    </div>
  );
}

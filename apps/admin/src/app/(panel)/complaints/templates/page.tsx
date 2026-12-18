import Link from 'next/link';
import { TemplateManager } from '@/components/complaints/TemplateManager';
import { Forbidden, PartialDataNotice } from '@/components/shell/States';
import { canEditUnits, canManageComplaints } from '@/lib/nav/menu';
import { loadCategories, loadTemplates } from '@/lib/server/complaints';
import { requireMe } from '@/lib/server/me';
import { loadUnits } from '@/lib/server/units';
import { tr } from '@/messages/tr';

/** Reply template management (K-044, K-077): UNIT_MANAGER, ADMIN, SUPER_ADMIN. */
export default async function TemplatesPage() {
  const me = await requireMe();
  if (!canManageComplaints(me.role)) return <Forbidden />;
  const t = tr.complaints.templates;
  const [templates, units, categories] = await Promise.all([loadTemplates(), loadUnits(), loadCategories()]);
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
          <p className="mt-2 text-base text-on-surface-variant">{t.lead}</p>
        </div>
        <Link href="/complaints" className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary">
          {tr.complaints.detail.back}
        </Link>
      </div>
      <PartialDataNotice show={!templates.ok || !units.ok || !categories.ok} />
      <TemplateManager templates={templates.items} units={units.units} categories={categories.items} admin={canEditUnits(me.role)} />
    </div>
  );
}

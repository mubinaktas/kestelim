import Link from 'next/link';
import { OnBehalfForm } from '@/components/complaints/OnBehalfForm';
import { Forbidden, PartialDataNotice } from '@/components/shell/States';
import { canAccess } from '@/lib/nav/menu';
import { loadCategoryDetails, loadNeighborhoods } from '@/lib/server/complaints';
import { requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

/** Complaint entered for a citizen who called or came in (§9, K-048, K-077). Same roles as the inbox. */
export default async function OnBehalfPage() {
  const me = await requireMe();
  if (!canAccess(me.role, 'complaints')) return <Forbidden />;
  const t = tr.complaints.onBehalf;
  const [categories, neighborhoods] = await Promise.all([loadCategoryDetails(), loadNeighborhoods()]);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
          <p className="mt-2 text-base text-on-surface-variant">{t.lead}</p>
        </div>
        <Link href="/complaints" className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary">
          {tr.complaints.detail.back}
        </Link>
      </div>
      <PartialDataNotice show={!categories.ok || !neighborhoods.ok} />
      <section className="rounded-lg bg-surface-lowest p-5 shadow-sm">
        <OnBehalfForm categories={categories.items} neighborhoods={neighborhoods.items} />
      </section>
    </div>
  );
}

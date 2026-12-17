import { NeighborhoodManager } from '@/components/content/NeighborhoodManager';
import { Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { errorMessage } from '@/lib/api/errors';
import type { AdminNeighborhood } from '@/lib/content/types';
import { canAccess } from '@/lib/nav/menu';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

/** Neighborhoods and muhtars (K-080, K-140): CONTENT_EDITOR, ADMIN, SUPER_ADMIN. */
export default async function Page() {
  const me = await requireMe();
  if (!canAccess(me.role, 'neighborhoods')) return <Forbidden />;
  const t = tr.content.neighborhoods;
  const res = await adminGet<AdminNeighborhood[]>('admin/neighborhoods');
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>
      {res.ok ? (
        <NeighborhoodManager neighborhoods={res.data} />
      ) : (
        <Banner tone="error" role="alert">
          {errorMessage(res.error)}
        </Banner>
      )}
    </div>
  );
}

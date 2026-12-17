import { ContactManager } from '@/components/content/ContactManager';
import { Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { errorMessage } from '@/lib/api/errors';
import type { AdminContact } from '@/lib/content/types';
import { canAccess } from '@/lib/nav/menu';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

/** Emergency numbers (K-080, K-140): CONTENT_EDITOR, ADMIN, SUPER_ADMIN. */
export default async function Page() {
  const me = await requireMe();
  if (!canAccess(me.role, 'contacts')) return <Forbidden />;
  const t = tr.content.contacts;
  const res = await adminGet<AdminContact[]>('admin/emergency-contacts');
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>
      {res.ok ? (
        <ContactManager contacts={res.data} />
      ) : (
        <Banner tone="error" role="alert">
          {errorMessage(res.error)}
        </Banner>
      )}
    </div>
  );
}

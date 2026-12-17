import { SurveyManager } from '@/components/content/SurveyManager';
import { Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { errorMessage } from '@/lib/api/errors';
import type { AdminSurvey, NeighborhoodOption } from '@/lib/content/types';
import { canAccess } from '@/lib/nav/menu';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

/** Citizen surveys: draft → publish → close → results (K-087, K-142): CONTENT_EDITOR, ADMIN, SUPER_ADMIN. */
export default async function SurveysPage() {
  const me = await requireMe();
  if (!canAccess(me.role, 'surveys')) return <Forbidden />;
  const t = tr.content.surveys;
  const [list, hoods] = await Promise.all([adminGet<AdminSurvey[]>('admin/surveys'), adminGet<NeighborhoodOption[]>('admin/neighborhoods')]);
  const neighborhoods = hoods.ok ? hoods.data.map((n) => ({ id: n.id, name: n.name })) : [];
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>
      {list.ok ? (
        <SurveyManager surveys={list.data} neighborhoods={neighborhoods} />
      ) : (
        <Banner tone="error" role="alert">
          {errorMessage(list.error)}
        </Banner>
      )}
    </div>
  );
}

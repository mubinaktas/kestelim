import { Banner } from '@/components/ui/Banner';
import { requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

export default async function HomePage() {
  const me = await requireMe();
  const t = tr.home;
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
      <p className="text-base text-on-surface">{t.signedInAs.replace('{email}', me.email)}</p>
      <p className="text-base text-on-surface-variant">{t.role.replace('{role}', tr.roles[me.role] ?? me.role)}</p>
      <Banner tone="info">{t.comingSoon}</Banner>
    </div>
  );
}

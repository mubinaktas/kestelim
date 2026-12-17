import { MarketCard } from '@/components/content/MarketCard';
import { Disclosure } from '@/components/content/kit';
import { MarketForm } from '@/components/content/MarketForm';
import { EmptyState, Forbidden } from '@/components/shell/States';
import { Banner } from '@/components/ui/Banner';
import { errorMessage } from '@/lib/api/errors';
import type { AdminMarket, NeighborhoodOption } from '@/lib/content/types';
import { canAccess } from '@/lib/nav/menu';
import { adminGet, requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

/** Weekly market calendar + day exceptions (K-080, K-140): CONTENT_EDITOR, ADMIN, SUPER_ADMIN. */
export default async function MarketsPage() {
  const me = await requireMe();
  if (!canAccess(me.role, 'markets')) return <Forbidden />;
  const t = tr.content.markets;
  const [markets, hoods] = await Promise.all([adminGet<AdminMarket[]>('admin/markets'), adminGet<NeighborhoodOption[]>('admin/neighborhoods')]);
  const neighborhoods = hoods.ok ? hoods.data.map((n) => ({ id: n.id, name: n.name })) : [];
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>
        <p className="mt-2 max-w-3xl text-base text-on-surface-variant">{t.lead}</p>
      </div>
      {markets.ok ? (
        markets.data.length ? (
          <ul className="flex flex-col gap-4">
            {markets.data.map((m) => (
              <MarketCard key={m.id} market={m} neighborhoods={neighborhoods} />
            ))}
          </ul>
        ) : (
          <EmptyState>{t.empty}</EmptyState>
        )
      ) : (
        <Banner tone="error" role="alert">
          {errorMessage(markets.error)}
        </Banner>
      )}
      <Disclosure summary={t.add}>
        <MarketForm neighborhoods={neighborhoods} />
      </Disclosure>
    </div>
  );
}

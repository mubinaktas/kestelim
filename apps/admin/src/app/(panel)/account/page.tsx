import Link from 'next/link';
import { RegenerateRecoveryCodes } from '@/components/auth/RegenerateRecoveryCodes';
import { Banner } from '@/components/ui/Banner';
import { requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

const LOW_RECOVERY_CODES = 3;

export default async function AccountPage() {
  const me = await requireMe();
  const t = tr.account;
  const rows: Array<[string, string]> = [
    [t.email, me.email],
    [t.name, me.fullName ?? '—'],
    [t.role, tr.roles[me.role] ?? me.role],
  ];
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <h1 className="text-3xl font-semibold text-on-surface">{t.title}</h1>

      <dl className="grid gap-x-6 gap-y-3 rounded-lg border border-outline-variant bg-surface-lowest p-6 sm:grid-cols-[10rem_1fr]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-sm font-semibold text-on-surface-variant">{k}</dt>
            <dd className="text-base text-on-surface">{v}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="security" className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-surface-lowest p-6">
        <h2 id="security" className="text-xl font-semibold text-on-surface">
          {t.security}
        </h2>
        <div>
          <Link
            href="/change-password"
            className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary hover:bg-surface-low"
          >
            {t.changePassword}
          </Link>
        </div>
        <p className="text-base text-on-surface">{t.recoveryLeft.replace('{count}', String(me.recoveryCodesLeft))}</p>
        {me.recoveryCodesLeft <= LOW_RECOVERY_CODES ? <Banner tone="warning">{t.recoveryLow}</Banner> : null}
        <h3 className="text-lg font-semibold text-on-surface">{t.regenerateTitle}</h3>
        <RegenerateRecoveryCodes />
      </section>
    </div>
  );
}

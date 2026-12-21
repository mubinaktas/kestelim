'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import { api, type StaffMe } from '@/lib/api';
import { clearTokens, loadTokens } from '@/lib/session';
import { tr } from '@/messages/tr';

/** Signed-in shell: side navigation + guard that sends anonymous visitors to /login. */
export default function PanelLayout({ children }: { children: ReactNode }) {
  const t = tr.panel;
  const router = useRouter();
  const path = usePathname();
  const [me, setMe] = useState<StaffMe | null>(null);

  useEffect(() => {
    const tokens = loadTokens();
    if (!tokens) {
      router.replace('/login');
      return;
    }
    api<StaffMe>('/admin/auth/me', { token: tokens.accessToken })
      .then(setMe)
      .catch(() => {
        clearTokens();
        router.replace('/login');
      });
  }, [router]);

  async function logout() {
    const tokens = loadTokens();
    if (tokens) await api('/admin/auth/logout', { body: { refreshToken: tokens.refreshToken } }).catch(() => undefined);
    clearTokens();
    router.replace('/login');
  }

  if (!me) return <p className="p-8 text-on-surface-variant">{t.loading}</p>;

  const nav = [
    { href: '/panel', label: t.navHome },
    { href: '/panel/complaints', label: t.navComplaints },
    { href: '/panel/pharmacies', label: t.navPharmacies },
    { href: '/panel/markets', label: t.navMarkets },
    { href: '/panel/units', label: t.navUnits },
    { href: '/panel/neighborhoods', label: t.navNeighborhoods },
    { href: '/panel/staff', label: t.navStaff },
    { href: '/panel/audit', label: t.navAudit },
  ];
  return (
    <div className="min-h-screen md:grid md:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="flex flex-col gap-6 bg-gradient-to-b from-[var(--kt-hero-top)] to-[var(--kt-hero-bottom)] p-4 text-white md:p-6">
        <div className="flex items-center gap-3">
          <Image src="/kestel-logo.png" alt={tr.logoAlt} width={44} height={44} className="rounded-full bg-white" />
          <div className="leading-tight">
            <p className="font-bold">{tr.brandName}</p>
            <p className="text-sm text-white/85">{tr.brandSubtitle}</p>
          </div>
        </div>
        <nav aria-label={t.navLabel} className="flex flex-wrap gap-2 md:flex-col">
          {nav.map((n) => {
            const active = n.href === '/panel' ? path === n.href : path.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-12 items-center rounded-sm px-4 font-semibold ${active ? 'bg-white text-[var(--kt-hero-top)]' : 'text-white hover:bg-white/15'}`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col gap-2 text-sm">
          <p className="font-semibold">{me.fullName ?? me.email}</p>
          <p className="text-white/85">{me.role}</p>
          <Button variant="secondary" className="bg-white text-[var(--kt-hero-top)]" onClick={() => void logout()}>
            {t.logout}
          </Button>
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

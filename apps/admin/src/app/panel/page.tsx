'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { api, type StaffMe } from '@/lib/api';
import { clearTokens, loadTokens } from '@/lib/session';
import { tr } from '@/messages/tr';

/** Signed-in landing page. Real panel modules arrive in later Faz 1 work. */
export default function PanelPage() {
  const t = tr.panel;
  const router = useRouter();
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
  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-3xl font-semibold text-on-surface">{t.welcome(me.fullName ?? me.email)}</h1>
      <p className="mt-2 text-on-surface-variant">
        {t.role}: {me.role}
      </p>
      <p className="mt-6 text-on-surface-variant">{t.soon}</p>
      <Button variant="secondary" className="mt-8" onClick={() => void logout()}>
        {t.logout}
      </Button>
    </main>
  );
}

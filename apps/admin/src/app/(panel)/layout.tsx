import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { BrandMark } from '@/components/BrandMark';
import { LogoutButton } from '@/components/session/LogoutButton';
import { requireMe } from '@/lib/server/me';
import { tr } from '@/messages/tr';

/**
 * Signed-in area. A temporary password must be changed before anything else (K-030).
 * The role-based menu and unit scope come in the next slice.
 */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const me = await requireMe();
  if (me.mustChangePassword) redirect('/change-password');

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between gap-4 border-b border-outline-variant bg-surface-lowest px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 text-primary">
          <BrandMark className="size-9" />
          <div className="leading-tight">
            <p className="font-bold tracking-wide text-on-surface">{tr.brandName}</p>
            <p className="text-sm text-on-surface-variant">{tr.brandSubtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <p className="hidden text-sm text-on-surface-variant sm:block">{me.fullName ?? me.email}</p>
          <LogoutButton />
        </div>
      </header>
      <main className="px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { BrandMark } from '@/components/BrandMark';
import { LogoutButton } from '@/components/session/LogoutButton';
import { Icon, type IconName } from '@/components/ui/Icon';
import { activeKey, type MenuItem, type MenuKey } from '@/lib/nav/menu';
import { tr } from '@/messages/tr';

export type ShellItem = Pick<MenuItem, 'key' | 'href' | 'group'> & { icon: IconName; label: string };

type Props = {
  items: ShellItem[];
  userName: string;
  roleLabel: string;
  /** Unit scope line: "Tüm birimler", the user's unit names, or a hint when none is assigned. */
  scope: { title: string; lines: string[] };
  children: ReactNode;
};

const GROUPS = ['main', 'content', 'system'] as const;

export function PanelShell({ items, userName, roleLabel, scope, children }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active: MenuKey | null = activeKey(pathname, items);

  // Close the mobile menu after navigating.
  useEffect(() => setOpen(false), [pathname]);

  const nav = (
    <nav aria-label={tr.nav.label} className="flex flex-col gap-6">
      {GROUPS.map((g) => {
        const groupItems = items.filter((i) => i.group === g);
        if (!groupItems.length) return null;
        return (
          <div key={g}>
            <p className="px-3 text-xs font-semibold tracking-wide text-on-surface-variant uppercase">{tr.nav.groups[g]}</p>
            <ul className="mt-2 flex flex-col gap-1">
              {groupItems.map((i) => {
                const current = i.key === active;
                return (
                  <li key={i.key}>
                    <Link
                      href={i.href}
                      aria-current={current ? 'page' : undefined}
                      className={`flex min-h-12 items-center gap-3 rounded-sm px-3 text-base font-medium ${
                        current ? 'bg-primary-container text-on-primary-container' : 'text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      <Icon name={i.icon} className="size-5 shrink-0" />
                      {i.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  const scopeBox = (
    <div className="rounded-md bg-surface-low p-3 text-sm">
      <p className="flex items-center gap-2 font-semibold text-on-surface">
        <Icon name="building" className="size-4 shrink-0" />
        {scope.title}
      </p>
      {scope.lines.length ? (
        <ul className="mt-1 flex flex-col gap-0.5 text-on-surface-variant">
          {scope.lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[18rem_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only z-50 rounded-sm bg-primary px-4 py-3 font-semibold text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {tr.nav.skip}
      </a>

      <header className="flex items-center justify-between gap-3 border-b border-outline-variant bg-surface-lowest px-4 py-2 lg:hidden">
        <div className="flex items-center gap-2 text-primary">
          <BrandMark className="size-9" />
          <span className="font-bold tracking-wide text-on-surface">{tr.brandName}</span>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
          className="flex min-h-12 min-w-12 items-center justify-center rounded-sm text-on-surface hover:bg-surface-container"
        >
          <Icon name={open ? 'close' : 'menu'} label={open ? tr.nav.close : tr.nav.open} />
        </button>
      </header>

      <div id="mobile-menu" hidden={!open} className="border-b border-outline-variant bg-surface-lowest px-4 py-4 lg:hidden">
        <div className="flex flex-col gap-5">
          {nav}
          {scopeBox}
          <LogoutButton fullWidth />
        </div>
      </div>

      <aside className="hidden border-r border-outline-variant bg-surface-lowest px-4 py-6 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:gap-6 lg:overflow-y-auto">
        <div className="flex items-center gap-3 px-2 text-primary">
          <BrandMark className="size-10" />
          <div className="leading-tight">
            <p className="font-bold tracking-wide text-on-surface">{tr.brandName}</p>
            <p className="text-sm text-on-surface-variant">{tr.brandSubtitle}</p>
          </div>
        </div>
        {nav}
        <div className="mt-auto flex flex-col gap-3">
          {scopeBox}
          <div className="px-1 text-sm">
            <p className="font-semibold text-on-surface">{userName}</p>
            <p className="text-on-surface-variant">{roleLabel}</p>
          </div>
          <LogoutButton fullWidth />
        </div>
      </aside>

      <main id="main" tabIndex={-1} className="min-w-0 px-4 py-6 outline-none sm:px-6 lg:px-10 lg:py-10">
        {children}
      </main>
    </div>
  );
}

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
  /** Roles that work on complaints find one by its number from any screen. */
  findComplaints: boolean;
  children: ReactNode;
};

const GROUPS = ['main', 'content', 'system'] as const;

export function PanelShell({ items, userName, roleLabel, scope, findComplaints, children }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active: MenuKey | null = activeKey(pathname, items);

  // Close the mobile menu after navigating.
  useEffect(() => setOpen(false), [pathname]);

  /** The same list at the side and, on a phone, under the menu button. The open page has the app's navy pill. */
  const nav = (
    <nav aria-label={tr.nav.label} className="flex flex-col gap-5">
      {GROUPS.map((g) => {
        const groupItems = items.filter((i) => i.group === g);
        if (!groupItems.length) return null;
        return (
          <div key={g}>
            <p className="px-3 text-xs font-bold tracking-wider text-tertiary uppercase">{tr.nav.groups[g]}</p>
            <ul className="mt-1.5 flex flex-col gap-0.5">
              {groupItems.map((i) => {
                const current = i.key === active;
                return (
                  <li key={i.key}>
                    <Link
                      href={i.href}
                      aria-current={current ? 'page' : undefined}
                      className={`group flex min-h-12 items-center gap-3 rounded-sm px-2 text-base transition-colors lg:min-h-11 ${current ? 'bg-primary font-bold text-on-primary' : 'text-on-surface hover:bg-primary-container'}`}
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-primary-container text-primary group-aria-[current=page]:bg-white/16 group-aria-[current=page]:text-on-primary">
                        <Icon name={i.icon} className="size-[1.125rem]" />
                      </span>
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
    <div className="rounded-md bg-primary-container p-3 text-sm text-on-primary-container">
      <p className="flex items-center gap-2 font-bold">
        <Icon name="building" className="size-4 shrink-0" />
        {scope.title}
      </p>
      {scope.lines.length ? (
        <ul className="mt-1 flex flex-col gap-0.5">
          {scope.lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only z-50 rounded-sm bg-surface-lowest px-4 py-3 font-semibold text-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {tr.nav.skip}
      </a>

      {/* The app's navy bar: name at the left, search, and who is signed in. */}
      <header className="on-navy sticky top-0 z-40 flex h-16 items-center gap-4 bg-primary px-4 text-on-primary lg:px-6">
        <div className="flex min-w-0 items-center gap-3 lg:w-60 lg:shrink-0">
          <BrandMark className="size-10 shrink-0" />
          <div className="min-w-0 leading-tight">
            <p className="text-lg font-bold tracking-wide">{tr.brandName}</p>
            <p className="truncate text-sm">{tr.brandSubtitle}</p>
          </div>
        </div>
        {findComplaints ? (
          <form action="/complaints" method="get" role="search" aria-label={tr.nav.findLabel} className="hidden flex-1 lg:block">
            <div className="flex min-h-11 w-full max-w-lg items-center gap-2 rounded-sm bg-surface-lowest px-3 text-on-surface-variant">
              <Icon name="search" className="size-5 shrink-0" />
              <input name="q" type="search" maxLength={100} aria-label={tr.nav.findLabel} placeholder={tr.nav.findHint} className="min-h-10 w-full bg-transparent text-base text-on-surface outline-none placeholder:text-on-surface-variant" />
            </div>
          </form>
        ) : null}
        <div className="ml-auto hidden items-center gap-3 text-sm lg:flex">
          <div className="min-w-0 text-right leading-tight">
            <p className="truncate font-bold">{userName}</p>
            <p>{roleLabel}</p>
          </div>
          <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-lowest font-bold text-primary">
            {initials(userName)}
          </span>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
          className="ml-auto flex min-h-12 min-w-12 items-center justify-center rounded-sm hover:bg-white/12 lg:hidden"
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

      <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="hidden border-r border-outline-variant bg-surface-lowest px-3 py-5 lg:sticky lg:top-16 lg:flex lg:h-[calc(100vh-4rem)] lg:flex-col lg:gap-5 lg:overflow-y-auto">
          {nav}
          <div className="mt-auto flex flex-col gap-3 pt-2">
            {scopeBox}
            <LogoutButton fullWidth />
          </div>
        </aside>
        <main id="main" tabIndex={-1} className="min-w-0 px-4 py-6 outline-none sm:px-6 lg:px-10 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

/** "Ayşe Nur Örnek" → "AÖ", in Turkish capitals. */
function initials(name: string): string {
  const words = name.replace(/\[.*?\]/g, '').trim().split(/\s+/).filter(Boolean);
  return [words[0], words.length > 1 ? words[words.length - 1] : ''].map((w) => (w ? [...w][0] : '')).join('').toLocaleUpperCase('tr-TR');
}

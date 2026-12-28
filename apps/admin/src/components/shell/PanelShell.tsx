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

  /** The same list on the navy side bar and, in light, under the phone's menu button. */
  const nav = (navy: boolean) => (
    <nav aria-label={tr.nav.label} className={`flex flex-col ${navy ? 'gap-5' : 'gap-6'}`}>
      {GROUPS.map((g) => {
        const groupItems = items.filter((i) => i.group === g);
        if (!groupItems.length) return null;
        return (
          <div key={g}>
            <p className={`px-3 text-xs font-semibold tracking-wider uppercase ${navy ? 'text-on-hero/85' : 'text-on-surface-variant'}`}>{tr.nav.groups[g]}</p>
            <ul className="mt-1.5 flex flex-col gap-0.5">
              {groupItems.map((i) => {
                const current = i.key === active;
                return (
                  <li key={i.key}>
                    <Link
                      href={i.href}
                      aria-current={current ? 'page' : undefined}
                      className={
                        navy
                          ? `flex min-h-11 items-center gap-3 rounded-sm px-3 text-[0.9375rem] font-medium text-on-hero transition-colors ${current ? 'bg-white/16 font-semibold shadow-[inset_3px_0_0_#5ad1b8]' : 'hover:bg-white/8'}`
                          : `flex min-h-12 items-center gap-3 rounded-sm px-3 text-base font-medium ${current ? 'bg-primary-container text-on-primary-container' : 'text-on-surface hover:bg-surface-container'}`
                      }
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

  const scopeBox = (navy: boolean) => (
    <div className={`rounded-md p-3 text-sm ${navy ? 'bg-white/8 text-on-hero' : 'bg-surface-low text-on-surface'}`}>
      <p className="flex items-center gap-2 font-semibold">
        <Icon name="building" className="size-4 shrink-0" />
        {scope.title}
      </p>
      {scope.lines.length ? (
        <ul className={`mt-1 flex flex-col gap-0.5 ${navy ? 'text-on-hero/85' : 'text-on-surface-variant'}`}>
          {scope.lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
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
          {nav(false)}
          {scopeBox(false)}
          <LogoutButton fullWidth />
        </div>
      </div>

      <aside className="on-navy hidden bg-linear-to-b from-hero-top to-hero-bottom px-3 py-5 text-on-hero lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:gap-5 lg:overflow-y-auto">
        <div className="flex items-center gap-3 px-2">
          <BrandMark className="size-10 shrink-0" />
          <div className="leading-tight">
            <p className="font-bold tracking-wide">{tr.brandName}</p>
            <p className="text-sm text-on-hero/85">{tr.brandSubtitle}</p>
          </div>
        </div>
        {nav(true)}
        <div className="mt-auto flex flex-col gap-3 pt-2">
          {scopeBox(true)}
          <div className="flex items-center gap-3 px-1 text-sm">
            <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/16 font-semibold">
              {initials(userName)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">{userName}</p>
              <p className="text-on-hero/85">{roleLabel}</p>
            </div>
          </div>
          <LogoutButton fullWidth />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {findComplaints ? (
          <form action="/complaints" method="get" role="search" aria-label={tr.nav.findLabel} className="hidden items-center gap-3 border-b border-outline-variant bg-surface-lowest px-10 py-3 lg:flex">
            <div className="flex min-h-11 w-full max-w-md items-center gap-2 rounded-sm border border-outline bg-surface-lowest px-3 text-on-surface-variant focus-within:border-tertiary">
              <Icon name="search" className="size-5 shrink-0" />
              <input name="q" type="search" maxLength={100} aria-label={tr.nav.findLabel} placeholder={tr.nav.findHint} className="min-h-10 w-full bg-transparent text-base text-on-surface outline-none placeholder:text-on-surface-variant" />
            </div>
          </form>
        ) : null}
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

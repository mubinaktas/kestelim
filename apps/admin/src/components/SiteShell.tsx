'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { tr } from '@/messages/tr';

const LINKS = [
  { href: '/sikayet', label: 'Şikayet' },
  { href: '/sikayet/takip', label: 'Takip' },
  { href: '/duyurular', label: 'Duyurular' },
  { href: '/pazar', label: 'Semt pazarı' },
  { href: '/eczane', label: 'Nöbetçi eczane' },
  { href: '/#s1', label: 'Müdürlükler' },
  { href: '/#s2', label: 'Mahalleler' },
  { href: '/#s3', label: 'İletişim' },
];

/** Public citizen site frame: header, footer and the demo notice (CLAUDE.md §7, §12). */
export function SiteShell({ children }: { children: ReactNode }) {
  const t = tr.site;
  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-10 border-b border-outline-variant bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/kestel-logo.png" alt={tr.logoAlt} width={48} height={48} className="rounded-full bg-white" />
            <span className="text-xl font-bold text-primary">{tr.brandName}</span>
          </Link>
          <nav aria-label="Ana menü" className="flex flex-wrap gap-1 font-semibold">
            {LINKS.map((n) => (
              <Link key={n.href} href={n.href} className="flex min-h-11 items-center rounded-sm px-3 hover:bg-surface-container">
                {n.label}
              </Link>
            ))}
          </nav>
          <Link href="/login" className="ml-auto flex min-h-11 items-center rounded-sm bg-primary px-4 font-semibold text-on-primary">
            {t.staffLogin}
          </Link>
        </div>
      </header>
      {children}
      <footer className="bg-[var(--kt-hero-bottom)] text-white">
        <div className="mx-auto max-w-6xl space-y-1 px-4 py-6 text-sm text-white/90">
          <p>{t.demoNotice}</p>
          <p>{t.source}</p>
        </div>
      </footer>
    </div>
  );
}

export function PageHero({ title }: { title: string }) {
  return (
    <section className="bg-gradient-to-b from-[var(--kt-hero-top)] to-[var(--kt-hero-bottom)] text-white">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-4xl font-bold">{title}</h1>
        <p className="mt-2 text-white/90">{tr.citizen.callCenterHint}</p>
      </div>
    </section>
  );
}

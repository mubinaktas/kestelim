'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import units from '@/data/kestel-units.json';
import { api } from '@/lib/api';
import { tr } from '@/messages/tr';

type Neighborhood = { id: string; name: string; muhtar: { name: string | null; phone: string | null } | null };

const CALL_CENTER = '0224 372 10 01';
const EMAIL = 'belediye@kestel.bel.tr';
const ADDRESS = 'Kale Mahallesi, Cuma Caddesi No:1, Kestel / Bursa';
const norm = (v: string) => v.toLocaleLowerCase('tr');

/** Public home page of the citizen site: same content as the mobile app, readable on a phone. */
export default function PublicHome() {
  const t = tr.site;
  const [q, setQ] = useState('');
  const [neigh, setNeigh] = useState<Neighborhood[]>([]);
  useEffect(() => {
    api<Neighborhood[]>('/neighborhoods').then(setNeigh).catch(() => setNeigh([]));
  }, []);
  const match = (s: string) => norm(s).includes(norm(q));
  const svc = t.services.filter(([n, d]) => match(`${n} ${d}`));
  const un = (units as string[]).filter(match);
  const ne = neigh.filter((n) => match(`${n.name} ${n.muhtar?.name ?? ''}`));
  const empty = q && !svc.length && !un.length && !ne.length;

  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-10 border-b border-outline-variant bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/kestel-logo.png" alt={tr.logoAlt} width={48} height={48} className="rounded-full bg-white" />
            <span className="text-xl font-bold text-primary">{tr.brandName}</span>
          </Link>
          <nav aria-label="Ana menü" className="flex flex-wrap gap-1 font-semibold">
            {t.nav.map((n, i) => (
              <a key={n} href={`#s${i}`} className="flex min-h-11 items-center rounded-sm px-3 hover:bg-surface-container">
                {n}
              </a>
            ))}
          </nav>
          <Link href="/login" className="ml-auto flex min-h-11 items-center rounded-sm bg-primary px-4 font-semibold text-on-primary">
            {t.staffLogin}
          </Link>
        </div>
      </header>

      <section className="bg-gradient-to-b from-[var(--kt-hero-top)] to-[var(--kt-hero-bottom)] text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-14 md:py-20">
          <h1 className="text-4xl font-bold md:text-5xl">{t.heroTitle}</h1>
          <p className="max-w-2xl text-lg text-white/90">{t.heroLead}</p>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="mt-2 min-h-14 max-w-xl rounded-md bg-white px-5 text-lg text-black placeholder:text-neutral-600"
          />
        </div>
      </section>

      <main className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-10">
        {empty ? <p>{t.noMatch}</p> : null}

        {svc.length ? (
          <section id="s0" aria-labelledby="h0" className="flex flex-col gap-4 scroll-mt-24">
            <h2 id="h0" className="text-2xl font-bold">{t.servicesTitle}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {svc.map(([name, desc]) => (
                <div key={name} className="rounded-md border border-outline-variant bg-surface-low p-5">
                  <h3 className="text-lg font-bold text-primary">{name}</h3>
                  <p className="mt-1 text-on-surface-variant">{desc}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {un.length ? (
          <section id="s1" aria-labelledby="h1" className="flex flex-col gap-4 scroll-mt-24">
            <h2 id="h1" className="text-2xl font-bold">{t.unitsTitle}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {un.map((u) => (
                <li key={u} className="rounded-md border border-outline-variant bg-surface-low px-4 py-3 font-semibold">{u}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {ne.length ? (
          <section id="s2" aria-labelledby="h2" className="flex flex-col gap-4 scroll-mt-24">
            <h2 id="h2" className="text-2xl font-bold">{t.neighTitle}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ne.map((n) => (
                <li key={n.id} className="rounded-md border border-outline-variant bg-surface-low px-4 py-3">
                  <p className="font-semibold">{n.name}</p>
                  <p className="text-sm text-on-surface-variant">{n.muhtar?.name ?? '—'}</p>
                  {n.muhtar?.phone ? (
                    <a className="text-primary underline" href={`tel:${n.muhtar.phone.replace(/[^0-9+]/g, '')}`}>{n.muhtar.phone}</a>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section id="s3" aria-labelledby="h3" className="grid scroll-mt-24 gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-md border border-outline-variant bg-surface-low p-6">
            <h2 id="h3" className="text-2xl font-bold">{t.contactTitle}</h2>
            <p>{t.callCenter}: <a className="font-bold text-primary underline" href="tel:02243721001">{CALL_CENTER}</a></p>
            <p>{t.email}: <a className="text-primary underline" href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
            <p>{t.address}: {ADDRESS}</p>
          </div>
          <div className="flex flex-col gap-2 rounded-md bg-primary-container p-6 text-on-primary-container">
            <h2 className="text-2xl font-bold">{t.appTitle}</h2>
            <p>{t.appLead}</p>
            <div className="mt-2 flex gap-3 font-semibold">
              <span className="rounded-sm bg-black/80 px-4 py-3 text-white">Google Play · {t.appSoon}</span>
              <span className="rounded-sm bg-black/80 px-4 py-3 text-white">App Store · {t.appSoon}</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[var(--kt-hero-bottom)] text-white">
        <div className="mx-auto max-w-6xl space-y-1 px-4 py-6 text-sm text-white/90">
          <p>{t.demoNotice}</p>
          <p>{t.source}</p>
        </div>
      </footer>
    </div>
  );
}

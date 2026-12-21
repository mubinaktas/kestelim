import Link from 'next/link';
import { tr } from '@/messages/tr';

export default function PanelHome() {
  const t = tr.panel;
  return (
    <main className="mx-auto max-w-3xl p-6 md:p-10">
      <h1 className="text-3xl font-semibold text-on-surface">{t.homeTitle}</h1>
      <p className="mt-2 text-on-surface-variant">{t.soon}</p>
      <Link href="/panel/complaints" className="mt-6 inline-flex min-h-12 items-center rounded-sm bg-primary px-5 font-semibold text-on-primary">
        {t.navComplaints}
      </Link>
    </main>
  );
}

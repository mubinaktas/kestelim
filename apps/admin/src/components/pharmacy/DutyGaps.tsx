import Link from 'next/link';
import { Banner } from '@/components/ui/Banner';
import { addDays, todayIstanbul } from '@/lib/pharmacy/shifts';
import { adminGet } from '@/lib/server/me';
import { tr } from '@/messages/tr';
import type { AdminShift } from './types';

/** Warns on the home page while today or one of the next two days has no pharmacy on duty (K-303). A failed read says nothing here. */
export async function DutyGaps() {
  const today = todayIstanbul();
  const days = [today, addDays(today, 1), addDays(today, 2)];
  const read = await Promise.all(days.map((date) => adminGet<AdminShift[]>('admin/pharmacy-shifts', { date })));
  const empty = days.filter((_, i) => {
    const r = read[i]!;
    return r.ok && !r.data.length;
  });
  if (!empty.length) return null;
  return (
    <Banner tone="warning">
      <span className="font-semibold">{tr.pharmacy.gapsHome.replace('{days}', empty.map((d) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`).join(', '))}</span>{' '}
      <Link href={`/content/pharmacies?date=${empty[0]}`} className="font-semibold underline">
        {tr.pharmacy.gapsOpen}
      </Link>
    </Banner>
  );
}

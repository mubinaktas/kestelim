import Link from 'next/link';
import type { StaffComplaint } from '@/lib/complaints/inbox';
import { formatDateTime } from '@/lib/format';
import { tr } from '@/messages/tr';
import { ComplaintBadges } from './Badges';

const t = tr.complaints;

/** One inbox row as a card: the whole title is the link (large target, reads well at phone width). */
export function ComplaintCard({ c, back }: { c: StaffComplaint; back: string }) {
  return (
    <article className="flex flex-col gap-2 rounded-lg bg-surface-lowest p-4 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-mono text-sm text-on-surface-variant">{c.trackingNo}</span>
        <span className="text-sm text-on-surface-variant">{formatDateTime(c.createdAt)}</span>
      </div>
      <h2 className="text-lg font-semibold">
        <Link href={`/complaints/${encodeURIComponent(c.id)}${back ? `?back=${encodeURIComponent(back)}` : ''}`} className="text-primary underline-offset-4 hover:underline">
          {c.title}
        </Link>
      </h2>
      <p className="text-sm text-on-surface-variant">
        {[t.kind[c.kind], c.categoryName, c.unitName ?? t.unassignedUnit, t.channel[c.channel]].filter(Boolean).join(' · ')}
      </p>
      <ComplaintBadges c={c} />
      {c.supportCount > 0 ? <p className="text-sm text-on-surface-variant">{t.supporters.replace('{n}', String(c.supportCount))}</p> : null}
    </article>
  );
}

import Link from 'next/link';
import { tr } from '@/messages/tr';

const linkClass = 'inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-4 font-semibold text-primary hover:bg-surface-low';

/** Previous / next links for offset-paged lists; `href(offset)` builds the target and keeps the filters. */
export function Pager({ total, offset, limit, href }: { total: number; offset: number; limit: number; href: (offset: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  const page = Math.floor(offset / limit) + 1;
  const label = tr.content.common.pageOf.replace('{page}', String(page)).replace('{pages}', String(pages));
  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-3">
      {page > 1 ? (
        <Link href={href(Math.max(0, offset - limit))} className={linkClass}>
          {tr.content.common.previous}
        </Link>
      ) : null}
      <span className="text-base text-on-surface">{label}</span>
      {page < pages ? (
        <Link href={href(offset + limit)} className={linkClass}>
          {tr.content.common.next}
        </Link>
      ) : null}
    </nav>
  );
}

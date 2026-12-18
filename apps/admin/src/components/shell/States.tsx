import Link from 'next/link';
import type { ReactNode } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Icon, type IconName } from '@/components/ui/Icon';
import { tr } from '@/messages/tr';

/** Full-width message for empty, forbidden and not-found screens — always with a way forward (CLAUDE.md §9). */
export function StateMessage({ icon, title, children, action }: { icon: IconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-lg border border-outline-variant bg-surface-lowest px-6 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-surface-container text-on-surface-variant">
        <Icon name={icon} className="size-6" />
      </span>
      <h1 className="text-2xl font-semibold text-on-surface">{title}</h1>
      {children ? <div className="text-base text-on-surface-variant">{children}</div> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </section>
  );
}

export function HomeLink() {
  return (
    <Link href="/" className="inline-flex min-h-12 items-center rounded-sm border border-outline bg-surface-lowest px-5 font-semibold text-primary hover:bg-surface-low">
      {tr.states.home}
    </Link>
  );
}

export function Forbidden() {
  return (
    <StateMessage icon="lock" title={tr.states.forbiddenTitle} action={<HomeLink />}>
      {tr.states.forbiddenText}
    </StateMessage>
  );
}

export function EmptyState({ children }: { children?: ReactNode }) {
  return (
    <p role="status" className="rounded-md bg-surface-low px-4 py-6 text-center text-base text-on-surface-variant">
      {children ?? tr.states.empty}
    </p>
  );
}

/** Skeleton rows while a list loads; announced once to screen readers. */
export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">{tr.states.loading}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} aria-hidden="true" className="h-14 animate-pulse rounded-md bg-surface-container motion-reduce:animate-none" />
      ))}
    </div>
  );
}

/**
 * A supporting list (units, services, categories, templates…) could not be read. The page still works with what it has,
 * but says so out loud: an empty drop-down after a failed request must not look like "there are none" (CLAUDE.md §9).
 */
export function PartialDataNotice({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <Banner tone="warning" role="alert" title={tr.states.partialTitle}>
      {tr.states.partialText}
    </Banner>
  );
}

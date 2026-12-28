'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, type ReactNode, type SelectHTMLAttributes } from 'react';
import { Banner } from '@/components/ui/Banner';
import { TextField } from '@/components/ui/TextField';
import { errorMessage, type ApiError } from '@/lib/api/errors';
import type { BffResult } from '@/lib/bff-client';
import { pictureSrc } from '@/lib/content/pictures';
import { parseCoordinate } from '@/lib/pharmacy/shifts';
import { tr } from '@/messages/tr';

export const text = (d: FormData, key: string): string => String(d.get(key) ?? '').trim();

/** Shared state of a content form: busy flag, a local (pre-send) problem and the API's error. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState<string | null>(null);
  return {
    busy,
    problem,
    error,
    done,
    fail: (message: string) => {
      setDone(null);
      setError(null);
      setProblem(message);
    },
    /** Runs one API call; on success refreshes the server data and calls `after`. Returns whether it worked. */
    async run<T>(call: () => Promise<BffResult<T>>, { after, message }: { after?: (data: T) => void; message?: string } = {}): Promise<boolean> {
      setBusy(true);
      setProblem(null);
      setError(null);
      setDone(null);
      const res = await call();
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        return false;
      }
      after?.(res.data);
      if (message) setDone(message);
      router.refresh();
      return true;
    },
  };
}

export type Action = ReturnType<typeof useAction>;

/** Problem / error / success banners of a form, announced to screen readers. */
export function Status({ a }: { a: Action }): ReactNode {
  return (
    <>
      {a.problem ? (
        <Banner tone="error" role="alert">
          {a.problem}
        </Banner>
      ) : null}
      {a.error ? (
        <Banner tone="error" role="alert">
          {errorMessage(a.error)}
        </Banner>
      ) : null}
      {a.done ? (
        <Banner tone="success" role="status">
          {a.done}
        </Banner>
      ) : null}
    </>
  );
}

const selectClass = 'min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface';

export function SelectField({ id, label, hint, children, ...rest }: Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> & { id: string; label: string; hint?: string; children: ReactNode }) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-on-surface">
        {label}
      </label>
      <select id={id} aria-describedby={hintId} className={selectClass} {...rest}>
        {children}
      </select>
      {hint ? (
        <p id={hintId} className="text-sm text-on-surface-variant">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Source + the day it was checked: required for every published fact (CLAUDE.md §0.2). */
export function SourceFields({ idp, source, checkedAt }: { idp: string; source?: string | null; checkedAt?: string | null }) {
  const t = tr.content.common;
  return (
    <fieldset className="grid gap-4 rounded-md border border-outline-variant p-4 sm:grid-cols-2">
      <legend className="px-1 text-sm font-semibold text-on-surface">{t.sourceLegend}</legend>
      <TextField id={`${idp}-source`} name="source" label={t.source} hint={t.sourceHint} defaultValue={source ?? ''} maxLength={300} />
      <TextField id={`${idp}-checked`} name="sourceCheckedOn" type="date" label={t.checkedOn} hint={t.checkedOnHint} defaultValue={checkedAt ? checkedAt.slice(0, 10) : ''} />
    </fieldset>
  );
}

/** Optional latitude/longitude pair; `read` returns null/NaN as `parseCoordinate` does. */
export function CoordFields({ idp, lat, lng }: { idp: string; lat?: number | null; lng?: number | null }) {
  const t = tr.content.common;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField id={`${idp}-lat`} name="lat" label={t.lat} hint={t.coordHint} inputMode="decimal" defaultValue={lat ?? ''} />
      <TextField id={`${idp}-lng`} name="lng" label={t.lng} inputMode="decimal" defaultValue={lng ?? ''} />
    </div>
  );
}

export function readCoords(d: FormData): { lat: number | null; lng: number | null } | null {
  const lat = parseCoordinate(text(d, 'lat'), 90);
  const lng = parseCoordinate(text(d, 'lng'), 180);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return { lat, lng };
}

/** The picture of an entry as the app shows it; one that cannot be read leaves its place empty instead of a broken mark. */
export function Thumb({ url, portrait = false }: { url: string | null | undefined; portrait?: boolean }) {
  const [lost, setLost] = useState<string | null>(null);
  if (!url || lost === url) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={pictureSrc(url)}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setLost(url)}
      className={`shrink-0 rounded-md bg-surface-low object-cover ${portrait ? 'aspect-[3/4] w-20 object-top sm:w-24' : 'aspect-[4/3] w-28 sm:w-44'}`}
    />
  );
}

export function PictureField({ idp, name = 'imageUrl', label, value }: { idp: string; name?: string; label?: string; value?: string | null }) {
  const t = tr.content.common;
  return <TextField id={`${idp}-${name}`} name={name} label={label ?? t.picture} hint={t.pictureHint} defaultValue={value ?? ''} maxLength={1000} />;
}

/** Collapsible block for "add new" forms, closed by default (keeps long lists readable). */
export function Disclosure({ summary, children }: { summary: string; children: ReactNode }) {
  const id = useId();
  return (
    <details className="rounded-md border border-outline-variant bg-surface-lowest px-4 py-1 open:pb-4">
      <summary id={id} className="min-h-12 cursor-pointer content-center text-base font-semibold text-primary">
        {summary}
      </summary>
      <div className="mt-3 flex flex-col gap-4">{children}</div>
    </details>
  );
}

export const cardClass = 'flex flex-col [overflow-wrap:anywhere] gap-3 rounded-lg border border-outline-variant bg-surface-lowest p-4';

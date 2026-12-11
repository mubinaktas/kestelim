import type { InputHTMLAttributes } from 'react';

/** Labelled checkbox with a 48px row (CLAUDE.md §9 touch target). */
export function Checkbox({ label, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: string }) {
  return (
    <label className="flex min-h-12 items-center gap-3 text-base text-on-surface">
      <input type="checkbox" className="size-5 accent-primary" {...rest} />
      {label}
    </label>
  );
}

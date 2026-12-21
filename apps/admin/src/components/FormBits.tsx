import type { ReactNode, SelectHTMLAttributes } from 'react';

export function Select({ id, label, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <select id={id} className="min-h-12 rounded-sm border border-outline bg-surface-lowest px-3 text-base text-on-surface" {...rest}>
        {children}
      </select>
    </div>
  );
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-low p-5">
      {title ? <h2 className="text-xl font-bold">{title}</h2> : null}
      {children}
    </section>
  );
}

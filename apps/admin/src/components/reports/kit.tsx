import type { ReactNode } from 'react';

const section = 'flex flex-col gap-3 rounded-lg bg-surface-lowest p-5 shadow-sm';

/** Report table: caption for screen readers, first cell of each row is the row header, numbers right-aligned. */
export function Table({ caption, head, rows }: { caption: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] text-left text-base">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-outline-variant">
            {head.map((h, i) => (
              <th key={h} scope="col" className={`py-2 font-semibold ${i ? 'text-right' : ''}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className="border-b border-outline-variant last:border-0">
              {r.map((cell, i) => (i === 0 ? <th key={i} scope="row" className="py-2 pr-3 font-normal">{cell}</th> : <td key={i} className="py-2 text-right tabular-nums">{cell}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Section({ id, title, hint, children }: { id: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className={section} aria-labelledby={id}>
      <h2 id={id} className="text-xl font-semibold text-on-surface">
        {title}
      </h2>
      {hint ? <p className="text-sm text-on-surface-variant">{hint}</p> : null}
      {children}
    </section>
  );
}

'use client';

import { useId, useState, type ReactNode } from 'react';
import { tr } from '@/messages/tr';

/**
 * The fields of a filter form. On a phone they are folded behind one button, so that the list itself is on the first
 * screen; folded fields are still sent with the form. [active]: how many are in use, said on the button.
 */
export function FilterBox({ active, className, children }: { active: number; className: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const t = tr.filterBox;
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="flex min-h-12 w-full items-center justify-between gap-3 text-left text-base font-semibold text-primary sm:hidden"
      >
        <span>
          {t.title}
          {active ? <span className="ml-2 rounded-full bg-primary px-2.5 py-0.5 text-sm text-on-primary">{t.active.replace('{n}', String(active))}</span> : null}
        </span>
        <span aria-hidden="true" className={`transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}>
          ▾
        </span>
      </button>
      <div id={id} className={`${open ? 'mt-2' : 'max-sm:hidden'} ${className}`}>
        {children}
      </div>
    </>
  );
}

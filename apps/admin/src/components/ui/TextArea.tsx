import type { TextareaHTMLAttributes } from 'react';

type TextAreaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> & { id: string; label: string; hint?: string };

/** Multi-line counterpart of TextField: label, hint and input tied together for screen readers. */
export function TextArea({ id, label, hint, className = '', ...rest }: TextAreaProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-on-surface">
        {label}
      </label>
      <textarea
        id={id}
        aria-describedby={hintId}
        className={`rounded-sm border border-outline bg-surface-lowest px-4 py-3 text-base text-on-surface ${className}`}
        {...rest}
      />
      {hint ? (
        <p id={hintId} className="text-sm text-on-surface-variant">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

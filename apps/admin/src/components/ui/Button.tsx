import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary';

const variants: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary hover:brightness-110 active:brightness-95',
  secondary:
    'border border-outline bg-surface-lowest text-primary hover:bg-surface-low active:bg-surface-container',
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; fullWidth?: boolean };

/** At least 48px tall (CLAUDE.md §9 touch target); disabled state stays readable. */
export function Button({ variant = 'primary', fullWidth = false, className = '', type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-sm px-5 text-base font-semibold transition disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:brightness-100 ${
        variants[variant]
      } ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    />
  );
}

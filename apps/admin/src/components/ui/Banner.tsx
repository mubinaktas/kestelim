import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export type Tone = 'info' | 'success' | 'warning' | 'error' | 'neutral';

const toneStyles: Record<Tone, { box: string; icon: IconName }> = {
  info: { box: 'bg-info-container text-on-info-container', icon: 'info' },
  success: { box: 'bg-success-container text-on-success-container', icon: 'check' },
  warning: { box: 'bg-warning-container text-on-warning-container', icon: 'warning' },
  error: { box: 'bg-error-container text-on-error-container', icon: 'error' },
  neutral: { box: 'bg-neutral-container text-on-neutral-container', icon: 'info' },
};

type BannerProps = {
  tone?: Tone;
  title?: string;
  children: ReactNode;
  /** `status` announces politely to screen readers; use `alert` only for errors the user must act on. */
  role?: 'status' | 'alert';
  id?: string;
};

/** Same role as the mobile `InfoBanner`: icon + title + text, never colour alone (docs/TASARIM-SISTEMI.md). */
export function Banner({ tone = 'info', title, children, role = 'status', id }: BannerProps) {
  const style = toneStyles[tone];
  return (
    <div id={id} role={role} className={`flex gap-3 rounded-md p-4 ${style.box}`}>
      <Icon name={style.icon} className="mt-0.5 size-5 shrink-0" />
      <div className="flex flex-col gap-1 text-sm leading-relaxed">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div>{children}</div>
      </div>
    </div>
  );
}

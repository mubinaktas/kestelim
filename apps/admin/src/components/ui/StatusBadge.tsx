import { Icon, type IconName } from './Icon';
import type { Tone } from './Banner';

const styles: Record<Tone, { box: string; icon: IconName }> = {
  info: { box: 'bg-info-container text-on-info-container', icon: 'info' },
  success: { box: 'bg-success-container text-on-success-container', icon: 'check' },
  warning: { box: 'bg-warning-container text-on-warning-container', icon: 'warning' },
  error: { box: 'bg-error-container text-on-error-container', icon: 'error' },
  neutral: { box: 'bg-neutral-container text-on-neutral-container', icon: 'info' },
};

/** Small status pill: icon + text, never colour alone (CLAUDE.md §9). */
export function StatusBadge({ tone, children }: { tone: Tone; children: string }) {
  const s = styles[tone];
  return (
    <span className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-sm font-medium whitespace-nowrap ${s.box}`}>
      <Icon name={s.icon} className="size-4 shrink-0" />
      {children}
    </span>
  );
}

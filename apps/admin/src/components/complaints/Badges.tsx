import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Tone } from '@/components/ui/Banner';
import { slaState, type StaffComplaint } from '@/lib/complaints/inbox';
import { tr } from '@/messages/tr';

const t = tr.complaints;
const STATUS_TONE: Record<string, Tone> = {
  RECEIVED: 'info',
  TRIAGED: 'info',
  ASSIGNED: 'info',
  IN_PROGRESS: 'info',
  REOPENED: 'warning',
  RESOLVED: 'success',
  CLOSED: 'neutral',
  REJECTED: 'neutral',
};

/** Status, priority, SLA and moderation as icon + text badges (never colour alone, §9). */
export function ComplaintBadges({ c, now }: { c: StaffComplaint; now?: number }) {
  const sla = slaState(c, now);
  return (
    <span className="flex flex-wrap gap-2">
      <StatusBadge tone={STATUS_TONE[c.status] ?? 'neutral'}>{t.status[c.status] ?? c.status}</StatusBadge>
      {c.priority === 'HIGH' || c.priority === 'URGENT' ? <StatusBadge tone={c.priority === 'URGENT' ? 'error' : 'warning'}>{`${t.filters.priority}: ${t.priority[c.priority]}`}</StatusBadge> : null}
      {sla.kind === 'breached' ? <StatusBadge tone="error">{t.sla.breached.replace('{h}', String(sla.hours))}</StatusBadge> : null}
      {sla.kind === 'due' && sla.soon ? <StatusBadge tone="warning">{t.sla.due.replace('{h}', String(sla.hours))}</StatusBadge> : null}
      {c.moderationStatus === 'FLAGGED' ? <StatusBadge tone="warning">{t.flagged}</StatusBadge> : null}
      {c.moderationStatus === 'HIDDEN' ? <StatusBadge tone="neutral">{t.hidden}</StatusBadge> : null}
    </span>
  );
}

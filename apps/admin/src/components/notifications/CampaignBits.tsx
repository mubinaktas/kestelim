'use client';

import { Status, useAction } from '@/components/content/kit';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Tone } from '@/components/ui/Banner';
import { bff } from '@/lib/bff-client';
import type { CampaignStatus } from '@/lib/notifications/campaigns';
import { tr } from '@/messages/tr';

const t = tr.notifications;
const TONE: Record<CampaignStatus, Tone> = { SCHEDULED: 'info', SENDING: 'warning', SENT: 'success', CANCELLED: 'neutral', FAILED: 'error' };

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  return <StatusBadge tone={TONE[status] ?? 'neutral'}>{t.statuses[status] ?? status}</StatusBadge>;
}

/** Stops a scheduled or running campaign (`POST /admin/notifications/{id}/cancel`); sent pushes cannot be recalled. */
/** Stays on the page once stopped ([cancellable] false): its "stopped" message must outlive the refreshed page. */
export function CancelCampaign({ id, cancellable }: { id: string; cancellable: boolean }) {
  const a = useAction();
  if (!cancellable && !a.done) return null;
  return (
    <div className="flex flex-col gap-3">
      <Status a={a} />
      {cancellable ? <ConfirmAction label={t.cancel} question={t.cancelConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/notifications/${id}/cancel`, { method: 'POST' }), { message: t.cancelled }))} /> : null}
    </div>
  );
}

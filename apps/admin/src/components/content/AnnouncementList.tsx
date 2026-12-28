'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmAction } from '@/components/ui/ConfirmAction';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { bff } from '@/lib/bff-client';
import { formatDateTime } from '@/lib/format';
import type { AdminAnnouncement, NeighborhoodOption } from '@/lib/content/types';
import { tr } from '@/messages/tr';
import { AnnouncementForm } from './AnnouncementForm';
import { cardClass, Status, Thumb, useAction } from './kit';

const t = tr.content.announcements;
const c = tr.content.common;
const stateTone = { SCHEDULED: 'info', LIVE: 'success', ENDED: 'neutral' } as const;

export function AnnouncementList({ items, neighborhoods }: { items: AdminAnnouncement[]; neighborhoods: NeighborhoodOption[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const a = useAction();
  return (
    <div className="flex flex-col gap-3">
      <Status a={a} />
      <ul className="flex flex-col gap-3">
        {items.map((n) => {
          const names = n.targetNeighborhoodIds.map((id) => neighborhoods.find((x) => x.id === id)?.name ?? id);
          return (
            <li key={n.id} className={cardClass}>
              <div className="flex items-start gap-4">
                <Thumb url={n.imageUrl} />
                <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-on-surface">{n.title}</h2>
                  <p className="text-sm text-on-surface-variant">
                    {t.window.replace('{from}', formatDateTime(n.publishStartAt)).replace('{to}', n.publishEndAt ? formatDateTime(n.publishEndAt) : t.openEnded)}
                  </p>
                  <p className="text-sm text-on-surface-variant">{t.target.replace('{names}', names.length ? names.join(', ') : c.wholeDistrict)}</p>
                </div>
                <span className="flex flex-wrap gap-1">
                  <StatusBadge tone="neutral">{t.types[n.type] ?? n.type}</StatusBadge>
                  <StatusBadge tone={stateTone[n.state]}>{t.states[n.state]}</StatusBadge>
                  {n.pushSentAt ? <StatusBadge tone="success">{t.pushSent}</StatusBadge> : n.pushRequestedAt ? <StatusBadge tone="warning">{t.pushRequested}</StatusBadge> : null}
                </span>
                </div>
              </div>
              {editing === n.id ? (
                <AnnouncementForm announcement={n} neighborhoods={neighborhoods} onDone={() => setEditing(null)} />
              ) : (
                <>
                  <p className="text-base whitespace-pre-line text-on-surface">{n.body}</p>
                  <div className="flex flex-wrap items-start gap-3">
                    <Button variant="secondary" onClick={() => setEditing(n.id)}>
                      {c.edit}
                    </Button>
                    <ConfirmAction label={c.delete} question={t.deleteConfirm} busy={a.busy} onConfirm={async () => void (await a.run(() => bff(`/bff/api/admin/announcements/${n.id}`, { method: 'DELETE' }), { message: c.deleted }))} />
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

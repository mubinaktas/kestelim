'use client';

import { useId, useState, type ReactNode } from 'react';
import { Banner } from './Banner';
import { Button } from './Button';
import { tr } from '@/messages/tr';

/**
 * A risky action asks once more in plain words before it runs (CLAUDE.md §9 "silme/iptal işlemlerinde onay").
 * Inline instead of a modal: keeps focus order simple for keyboard and screen-reader users.
 */
export function ConfirmAction({
  label,
  question,
  onConfirm,
  busy,
}: {
  label: ReactNode;
  question: string;
  onConfirm: () => void | Promise<void>;
  busy?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  const id = useId();
  if (!asking) {
    return (
      <Button variant="secondary" onClick={() => setAsking(true)} disabled={busy}>
        {label}
      </Button>
    );
  }
  return (
    <div className="flex flex-col gap-3" role="group" aria-labelledby={id}>
      <div id={id}>
        <Banner tone="warning">{question}</Banner>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button
          autoFocus
          disabled={busy}
          aria-busy={busy}
          onClick={async () => {
            await onConfirm();
            setAsking(false);
          }}
        >
          {tr.staff.actions.confirm}
        </Button>
        <Button variant="secondary" onClick={() => setAsking(false)} disabled={busy}>
          {tr.staff.actions.cancel}
        </Button>
      </div>
    </div>
  );
}

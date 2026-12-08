'use client';

import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { tr } from '@/messages/tr';

/** Admin-issued temporary password, shown exactly once (K-030). */
export function TemporaryPassword({ password }: { password: string }) {
  const t = tr.staff.created;
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <Banner tone="warning" title={t.title}>
        {t.text}
      </Banner>
      <p className="text-sm font-semibold text-on-surface">{t.password}</p>
      <p data-testid="temporary-password" className="rounded-md bg-surface-low px-4 py-3 font-mono text-lg break-all text-on-surface select-all">
        {password}
      </p>
      <div>
        <Button
          variant="secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(password);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? t.copied : t.copy}
        </Button>
      </div>
      <p className="text-sm text-on-surface-variant">{t.risk}</p>
    </div>
  );
}

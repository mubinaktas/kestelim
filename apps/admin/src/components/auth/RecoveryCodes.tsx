'use client';

import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { tr } from '@/messages/tr';

const t = tr.login;

/** Shows freshly issued recovery codes ONCE: copy, download as .txt, and an explicit "saved" confirmation. */
export function RecoveryCodes({ codes, onContinue, continueLabel }: { codes: string[]; onContinue: () => void; continueLabel?: string }) {
  const r = t.recovery;
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = [r.fileHeader, '', ...codes].join('\n');

  return (
    <div className="mt-6 flex flex-col gap-5">
      <Banner tone="warning">{r.warning}</Banner>
      <ul aria-label={r.listLabel} className="grid grid-cols-2 gap-2 rounded-lg border border-outline-variant bg-surface-lowest p-4 font-mono text-base">
        {codes.map((c) => (
          <li key={c} className="rounded-sm bg-surface-low px-3 py-2 text-center text-on-surface">
            {c}
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          variant="secondary"
          className="flex-1"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? r.copied : r.copy}
        </Button>
        <Button
          variant="secondary"
          className="flex-1"
          onClick={() => {
            const url = URL.createObjectURL(new Blob([text + '\n'], { type: 'text/plain;charset=utf-8' }));
            const a = document.createElement('a');
            a.href = url;
            a.download = r.fileName;
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          {r.download}
        </Button>
      </div>
      <label className="flex min-h-12 items-center gap-3 text-base text-on-surface">
        <input type="checkbox" className="size-6 accent-primary" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
        {r.confirm}
      </label>
      <Button fullWidth disabled={!saved} onClick={onContinue}>
        {continueLabel ?? r.continue}
      </Button>
    </div>
  );
}

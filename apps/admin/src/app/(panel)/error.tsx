'use client';

import { HomeLink, StateMessage } from '@/components/shell/States';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { tr } from '@/messages/tr';

/** Never a dead end: retry, go home, and a support number (the digest) to quote to IT (CLAUDE.md §9). */
export default function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <StateMessage
      icon="error"
      title={tr.states.errorTitle}
      action={
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={reset}>
            <Icon name="refresh" className="size-5" />
            {tr.states.retry}
          </Button>
          <HomeLink />
        </div>
      }
    >
      <p>{tr.states.errorText}</p>
      {error.digest ? <p className="mt-2 text-sm">{tr.errors.requestId.replace('{id}', error.digest)}</p> : null}
    </StateMessage>
  );
}

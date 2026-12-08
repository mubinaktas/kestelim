'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { bff } from '@/lib/bff-client';
import { tr } from '@/messages/tr';

export function LogoutButton({ variant = 'secondary', fullWidth = false }: { variant?: 'primary' | 'secondary'; fullWidth?: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant={variant}
      fullWidth={fullWidth}
      disabled={busy}
      aria-busy={busy}
      onClick={async () => {
        setBusy(true);
        await bff('/bff/auth/logout');
        // Cookies are cleared by the server even if the API could not be reached.
        window.location.assign('/login?reason=logged-out');
      }}
    >
      {busy ? tr.session.loggingOut : tr.session.logout}
    </Button>
  );
}

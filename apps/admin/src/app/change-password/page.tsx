import { AuthShell } from '@/components/auth/AuthShell';
import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';
import { requireMe } from '@/lib/server/me';

/** Forced after an admin-issued temporary password (`mustChangePassword`), also reachable voluntarily. */
export default async function ChangePasswordPage() {
  const me = await requireMe();
  return (
    <AuthShell>
      <ChangePasswordForm forced={me.mustChangePassword} />
    </AuthShell>
  );
}

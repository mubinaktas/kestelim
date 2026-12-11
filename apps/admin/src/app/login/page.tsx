import { AuthShell } from '@/components/auth/AuthShell';
import { LoginFlow } from '@/components/auth/LoginFlow';
import { safeNextPath } from '@/lib/session/next-path';
import { tr } from '@/messages/tr';

/** Staff login: e-mail + password, then mandatory TOTP (set up on first login) — CLAUDE.md §8.2, K-030. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const reasonKey = typeof params.reason === 'string' ? params.reason : undefined;
  const notice = reasonKey ? tr.login.reasons[reasonKey] : undefined;
  return (
    <AuthShell>
      <LoginFlow next={safeNextPath(params.next)} notice={notice} />
    </AuthShell>
  );
}

import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cookieName } from '../session/cookies.ts';
import { callApi } from './api.ts';
import { secureCookies } from './session.ts';

/** `GET /admin/auth/me` (StaffMeDto in packages/api-contract/openapi.json). */
export type StaffMe = {
  id: string;
  email: string;
  fullName: string | null;
  role: string;
  unitIds: string[];
  totpEnabled: boolean;
  mustChangePassword: boolean;
  recoveryCodesLeft: number;
};

export async function accessToken(): Promise<string | undefined> {
  return (await cookies()).get(cookieName('access', secureCookies()))?.value || undefined;
}

/** The signed-in staff member, or a redirect to /login. `proxy.ts` has already refreshed an expired access token. */
export async function requireMe(): Promise<StaffMe> {
  const token = await accessToken();
  if (!token) redirect('/login');
  const res = await callApi<StaffMe>('admin/auth/me', { accessToken: token });
  if (res.ok) return res.data;
  if (res.status === 401 || res.status === 403) redirect('/login?reason=expired');
  throw new Error(`staff profile unavailable: ${res.error.code}`);
}

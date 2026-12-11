import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { cookieName } from '../session/cookies.ts';
import { callApi, type ApiResult } from './api.ts';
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

/**
 * The signed-in staff member, or a redirect to /login. `proxy.ts` has already refreshed an expired access
 * token. Cached per request, so the layout and the page share one call.
 */
export const requireMe = cache(async (): Promise<StaffMe> => {
  const token = await accessToken();
  if (!token) redirect('/login');
  const res = await callApi<StaffMe>('admin/auth/me', { accessToken: token });
  if (res.ok) return res.data;
  if (res.status === 401 || res.status === 403) redirect('/login?reason=expired');
  throw new Error(`staff profile unavailable: ${res.error.code}`);
});

/** GET an admin endpoint from a server component with the caller's token. A dead session goes to /login. */
export async function adminGet<T>(path: string, query?: Record<string, string | number | boolean | undefined | null>): Promise<ApiResult<T>> {
  const token = await accessToken();
  if (!token) redirect('/login');
  const res = await callApi<T>(path, { accessToken: token, query });
  if (!res.ok && res.status === 401) redirect('/login?reason=expired');
  return res;
}

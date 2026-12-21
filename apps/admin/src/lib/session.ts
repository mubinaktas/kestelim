import type { TokenPair } from './api';

/**
 * Tokens live in sessionStorage: gone when the tab closes (short panel sessions, CLAUDE.md §8.2).
 * TODO(GÜVENLİK): move to httpOnly cookies via a Next route handler before production.
 */
const KEY = 'kestelim.staff.tokens';

export function saveTokens(t: TokenPair): void {
  sessionStorage.setItem(KEY, JSON.stringify(t));
}

export function loadTokens(): TokenPair | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as TokenPair) : null;
  } catch {
    return null;
  }
}

export function clearTokens(): void {
  sessionStorage.removeItem(KEY);
}

/** API call with the staff access token; on 401 refreshes once, then sends the user to /login. */
import { api, ApiRequestError } from './api';

export async function authedApi<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const tokens = loadTokens();
  if (!tokens) throw new ApiRequestError(401, 'NO_SESSION', '');
  try {
    return await api<T>(path, { ...init, token: tokens.accessToken });
  } catch (e) {
    if (!(e instanceof ApiRequestError) || e.status !== 401) throw e;
    try {
      const fresh = await api<TokenPair>('/admin/auth/refresh', { body: { refreshToken: tokens.refreshToken } });
      saveTokens(fresh);
      return await api<T>(path, { ...init, token: fresh.accessToken });
    } catch {
      clearTokens();
      if (typeof window !== 'undefined') window.location.replace('/login');
      throw new ApiRequestError(401, 'NO_SESSION', '');
    }
  }
}

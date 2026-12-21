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

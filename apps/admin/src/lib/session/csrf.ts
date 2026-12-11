/**
 * CSRF protection for the panel's own server routes (K-070): SameSite=Strict cookies, plus a double-submit
 * token (cookie value must equal the `x-csrf-token` header) and an Origin check on every state-changing request.
 */

export const CSRF_HEADER = 'x-csrf-token';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function newCsrfToken(): string {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString('base64url');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export type CsrfInput = {
  method: string;
  headerToken: string | null | undefined;
  cookieToken: string | null | undefined;
  /** `Origin` request header; browsers always send it on cross-origin and on POST requests. */
  origin: string | null | undefined;
  /** The panel's own origin, e.g. `https://panel.example.org`. */
  selfOrigin: string;
};

export function isCsrfSafe({ method, headerToken, cookieToken, origin, selfOrigin }: CsrfInput): boolean {
  if (SAFE_METHODS.has(method.toUpperCase())) return true;
  if (origin && origin !== selfOrigin) return false;
  if (!headerToken || !cookieToken || cookieToken.length < 32) return false;
  return constantTimeEqual(headerToken, cookieToken);
}

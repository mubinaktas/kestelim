import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import type { ApiError } from '../api/errors.ts';
import { clearedSessionCookies, cookieName, cookieOptions, sessionCookies, useSecureCookies, type CookieKind, type TokenPair } from '../session/cookies.ts';

export const secureCookies = () => useSecureCookies();

export function readCookie(req: NextRequest, kind: CookieKind): string | undefined {
  return req.cookies.get(cookieName(kind, secureCookies()))?.value || undefined;
}

export function setSession(res: NextResponse, pair: TokenPair): void {
  for (const c of sessionCookies(pair, secureCookies())) res.cookies.set(c.name, c.value, c.options);
  clearCookie(res, 'challenge');
}

export function clearSession(res: NextResponse): void {
  for (const c of clearedSessionCookies(secureCookies())) res.cookies.set(c.name, c.value, c.options);
}

export function setChallenge(res: NextResponse, token: string, expiresInSeconds: number): void {
  const secure = secureCookies();
  res.cookies.set(cookieName('challenge', secure), token, cookieOptions('challenge', secure, expiresInSeconds));
}

export function clearCookie(res: NextResponse, kind: CookieKind): void {
  const secure = secureCookies();
  res.cookies.set(cookieName(kind, secure), '', cookieOptions(kind, secure, 0));
}

/** Error response in the API's own format so the browser code handles both the same way. */
export function errorResponse(status: number, error: ApiError): NextResponse {
  return NextResponse.json(error, { status, headers: { 'cache-control': 'no-store' } });
}

export async function readJson<T>(req: Request): Promise<T | null> {
  try {
    const body = (await req.json()) as unknown;
    return body && typeof body === 'object' ? (body as T) : null;
  } catch {
    return null;
  }
}

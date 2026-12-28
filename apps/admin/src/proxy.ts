import { NextResponse, type NextRequest } from 'next/server';
import { callApi } from './lib/server/api.ts';
import { clearedSessionCookies, cookieName, cookieOptions, sessionCookies, useSecureCookies, type TokenPair } from './lib/session/cookies.ts';
import { contentSecurityPolicy, newNonce } from './lib/session/csp.ts';
import { CSRF_HEADER, isCsrfSafe, newCsrfToken } from './lib/session/csrf.ts';
import { createSingleFlight } from './lib/session/single-flight.ts';

/**
 * Runs before every page and `/bff/*` request (K-070):
 * 1. CSRF: state-changing `/bff/*` requests need a same-origin `Origin` and the double-submit token.
 * 2. Auth gate: everything except the login steps needs a panel session; pages redirect to /login.
 * 3. Silent refresh: an expired access cookie is renewed with the refresh cookie (one call per token).
 * 4. Content-Security-Policy with a nonce for this answer (K-277); Next.js reads it from the request header.
 */

/** Reachable without a session: the login page and the login steps (which carry their own challenge cookie). */
const PUBLIC_PATHS = new Set(['/login', '/bff/auth/login', '/bff/auth/totp/setup', '/bff/auth/totp/activate', '/bff/auth/totp/verify']);

type RefreshOutcome = { ok: true; pair: TokenPair } | { ok: false; unreachable: boolean };

const refreshOnce = createSingleFlight<RefreshOutcome>(async (refreshToken) => {
  const res = await callApi<TokenPair>('admin/auth/refresh', { method: 'POST', body: { refreshToken } });
  if (res.ok) return { ok: true, pair: res.data };
  return { ok: false, unreachable: res.status >= 500 };
});

function selfOrigin(req: NextRequest): string {
  return process.env.ADMIN_PUBLIC_ORIGIN?.replace(/\/+$/, '') || req.nextUrl.origin;
}

function json(status: number, code: string): NextResponse {
  return NextResponse.json({ code }, { status, headers: { 'cache-control': 'no-store' } });
}

export async function proxy(req: NextRequest): Promise<NextResponse> {
  const secure = useSecureCookies();
  const path = req.nextUrl.pathname;
  const isBff = path.startsWith('/bff/');
  const csrfName = cookieName('csrf', secure);
  const csrfCookie = req.cookies.get(csrfName)?.value;

  if (isBff) {
    const safe = isCsrfSafe({
      method: req.method,
      headerToken: req.headers.get(CSRF_HEADER),
      cookieToken: csrfCookie,
      origin: req.headers.get('origin'),
      selfOrigin: selfOrigin(req),
    });
    if (!safe) return json(403, 'CSRF_FAILED');
  }

  const csp = contentSecurityPolicy(newNonce(), secure, process.env.NODE_ENV === 'development');
  const next = (): NextResponse => {
    const headers = new Headers(req.headers);
    headers.set('content-security-policy', csp);
    return NextResponse.next({ request: { headers } });
  };

  // Applied to whatever response leaves this function.
  const finish = (res: NextResponse): NextResponse => {
    if (!csrfCookie) res.cookies.set(csrfName, newCsrfToken(), cookieOptions('csrf', secure, 12 * 3600));
    res.headers.set('cache-control', 'no-store');
    res.headers.set('content-security-policy', csp);
    return res;
  };

  if (PUBLIC_PATHS.has(path)) {
    const res = next();
    // /login?reason=… means the old session is gone (expired, revoked, logged out): drop its cookies.
    if (path === '/login' && req.nextUrl.searchParams.has('reason')) {
      for (const c of clearedSessionCookies(secure)) res.cookies.set(c.name, c.value, c.options);
    }
    return finish(res);
  }

  const access = req.cookies.get(cookieName('access', secure))?.value;
  if (access) return finish(next());

  const refresh = req.cookies.get(cookieName('refresh', secure))?.value;
  const unauthenticated = (reason: 'expired' | null, unreachable = false): NextResponse => {
    let res: NextResponse;
    if (isBff) res = json(unreachable ? 502 : 401, unreachable ? 'API_UNREACHABLE' : 'UNAUTHENTICATED');
    else {
      const url = new URL('/login', req.url);
      url.search = '';
      if (reason) url.searchParams.set('reason', reason);
      if (path !== '/') url.searchParams.set('next', path + req.nextUrl.search);
      res = NextResponse.redirect(url);
    }
    if (!unreachable) for (const c of clearedSessionCookies(secure)) res.cookies.set(c.name, c.value, c.options);
    return finish(res);
  };

  if (!refresh) return unauthenticated(null);

  let outcome: RefreshOutcome;
  try {
    outcome = await refreshOnce(refresh);
  } catch {
    outcome = { ok: false, unreachable: true };
  }
  if (!outcome.ok) return unauthenticated('expired', outcome.unreachable);

  // Hand the fresh tokens to this request's page/route handler AND store them in the browser.
  const cookies = sessionCookies(outcome.pair, secure);
  for (const c of cookies) req.cookies.set(c.name, c.value);
  const res = next();
  for (const c of cookies) res.cookies.set(c.name, c.value, c.options);
  return finish(res);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|robots.txt).*)'],
};

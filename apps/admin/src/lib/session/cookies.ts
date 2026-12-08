/**
 * Panel session cookies (K-070). Tokens never reach browser JavaScript: the access, refresh and login
 * challenge tokens live in httpOnly cookies and every API call goes through the panel's own server (`/bff/*`).
 * Only the CSRF token is readable by scripts (double-submit pattern).
 */

export type CookieKind = 'access' | 'refresh' | 'challenge' | 'csrf';

const baseNames: Record<CookieKind, string> = {
  access: 'kt_at',
  refresh: 'kt_rt',
  challenge: 'kt_ch',
  csrf: 'kt_csrf',
};

/**
 * Over HTTPS the `__Host-` prefix pins the cookie to this exact host and path `/` (no subdomain can set or
 * overwrite it). Plain HTTP (local development) cannot use the prefix or the Secure flag.
 */
export function cookieName(kind: CookieKind, secure: boolean): string {
  return secure ? `__Host-${baseNames[kind]}` : baseNames[kind];
}

export type CookieOptions = {
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'strict';
  path: '/';
  maxAge: number;
};

/** Access cookie expires a little before the token so the server never forwards an expired token. */
export const ACCESS_EXPIRY_MARGIN_SECONDS = 30;

export function cookieOptions(kind: CookieKind, secure: boolean, maxAgeSeconds: number): CookieOptions {
  return {
    httpOnly: kind !== 'csrf',
    secure,
    sameSite: 'strict',
    path: '/',
    maxAge: Math.max(0, Math.floor(maxAgeSeconds)),
  };
}

export type TokenPair = {
  accessToken: string;
  accessTokenExpiresIn: number;
  refreshToken: string;
  refreshTokenExpiresAt: string;
};

export type CookieWrite = { name: string; value: string; options: CookieOptions };

/** The two cookies that make up a panel session, with lifetimes taken from the API's answer. */
export function sessionCookies(pair: TokenPair, secure: boolean, now: Date = new Date()): CookieWrite[] {
  const refreshSeconds = (Date.parse(pair.refreshTokenExpiresAt) - now.getTime()) / 1000;
  const accessSeconds = Math.min(pair.accessTokenExpiresIn - ACCESS_EXPIRY_MARGIN_SECONDS, refreshSeconds);
  return [
    { name: cookieName('access', secure), value: pair.accessToken, options: cookieOptions('access', secure, accessSeconds) },
    { name: cookieName('refresh', secure), value: pair.refreshToken, options: cookieOptions('refresh', secure, refreshSeconds) },
  ];
}

/** Cookies to clear on logout, password change or a failed refresh. */
export function clearedSessionCookies(secure: boolean): CookieWrite[] {
  return (['access', 'refresh', 'challenge'] as const).map((kind) => ({
    name: cookieName(kind, secure),
    value: '',
    options: cookieOptions(kind, secure, 0),
  }));
}

/** Secure cookies unless explicitly running the panel over plain HTTP in development. */
export function useSecureCookies(env: Record<string, string | undefined> = process.env): boolean {
  if (env.ADMIN_INSECURE_COOKIES === 'true') return false;
  return env.NODE_ENV === 'production';
}

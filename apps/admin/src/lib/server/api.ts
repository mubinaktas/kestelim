import 'server-only';
import type { ApiError } from '../api/errors.ts';

/** Base URL of the KESTELİM API as seen from the panel's server (never exposed to the browser). */
export function apiBaseUrl(): string {
  return (process.env.ADMIN_API_BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
}

export type ApiResult<T> =
  | { ok: true; status: number; data: T; headers: Headers }
  | { ok: false; status: number; error: ApiError; headers: Headers };

type CallOptions = {
  method?: string;
  body?: unknown;
  accessToken?: string;
  /** Browser request whose user agent / forwarded-for chain is passed on for audit logs and rate limits. */
  from?: Request;
  query?: Record<string, string | number | boolean | undefined | null>;
};

const FORWARDED_HEADERS = ['user-agent', 'x-forwarded-for', 'x-request-id', 'accept-language'] as const;

/** Calls `/api/v1/<path>` on the API. Network failures become `API_UNREACHABLE` (HTTP 502), never a throw. */
export async function callApi<T>(path: string, { method = 'GET', body, accessToken, from, query }: CallOptions = {}): Promise<ApiResult<T>> {
  const url = new URL(`${apiBaseUrl()}/api/v1/${path.replace(/^\/+/, '')}`);
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));

  const headers = new Headers({ accept: 'application/json' });
  if (body !== undefined) headers.set('content-type', 'application/json');
  if (accessToken) headers.set('authorization', `Bearer ${accessToken}`);
  for (const h of FORWARDED_HEADERS) {
    const v = from?.headers.get(h);
    if (v) headers.set(h, v);
  }

  let res: Response;
  try {
    res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' });
  } catch {
    return { ok: false, status: 502, error: { code: 'API_UNREACHABLE' }, headers: new Headers() };
  }

  const text = await res.text();
  let json: unknown = undefined;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = undefined;
    }
  }
  if (res.ok) return { ok: true, status: res.status, data: json as T, headers: res.headers };
  const error = (json && typeof json === 'object' && 'code' in json ? json : { code: `HTTP_${res.status}` }) as ApiError;
  return { ok: false, status: res.status, error, headers: res.headers };
}

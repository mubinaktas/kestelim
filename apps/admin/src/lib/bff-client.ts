'use client';

import type { ApiError } from './api/errors.ts';
import { CSRF_HEADER } from './session/csrf.ts';

export type BffResult<T> = { ok: true; data: T } | { ok: false; status: number; error: ApiError };

function csrfToken(): string {
  for (const part of document.cookie.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === '__Host-kt_csrf' || name === 'kt_csrf') return decodeURIComponent(rest.join('='));
  }
  return '';
}

/** Calls the panel's own server (`/bff/*`); the session lives in httpOnly cookies, so no token is handled here. */
export async function bff<T = unknown>(path: string, { method = 'POST', body, headers = {} }: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<BffResult<T>> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', ...headers, [CSRF_HEADER]: csrfToken() },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return { ok: false, status: 0, error: { code: 'API_UNREACHABLE' } };
  }
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (res.ok) return { ok: true, data: json as T };
  const error = json && typeof json === 'object' && 'code' in json ? (json as ApiError) : { code: `HTTP_${res.status}` };
  return { ok: false, status: res.status, error };
}

/** Multipart upload through `/bff/api/*` (the browser sets the multipart boundary; CSRF header added). */
export async function bffUpload<T = unknown>(path: string, form: FormData): Promise<BffResult<T>> {
  let res: Response;
  try {
    res = await fetch(path, { method: 'POST', credentials: 'same-origin', headers: { [CSRF_HEADER]: csrfToken() }, body: form });
  } catch {
    return { ok: false, status: 0, error: { code: 'API_UNREACHABLE' } };
  }
  const json: unknown = await res.json().catch(() => null);
  if (res.ok) return { ok: true, data: json as T };
  const error = json && typeof json === 'object' && 'code' in json ? (json as ApiError) : { code: `HTTP_${res.status}` };
  return { ok: false, status: res.status, error };
}

/** Thin client for the KESTELİM API (/api/v1). Server error format: { code, message, requestId } (CLAUDE.md §15). */
const BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/v1${path}`, {
      method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
      headers: {
        ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiRequestError(0, 'NETWORK', '');
  }
  if (res.status === 204) return undefined as T;
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const d = (data ?? {}) as { code?: string; message?: unknown };
    const message = typeof d.message === 'string' ? d.message : '';
    throw new ApiRequestError(res.status, d.code ?? 'ERROR', message);
  }
  return data as T;
}

export type TokenPair = { accessToken: string; accessTokenExpiresIn: number; refreshToken: string };
export type LoginStep = { next: 'TOTP_SETUP' | 'TOTP_VERIFY'; challengeToken: string; challengeExpiresIn: number };
export type StaffMe = {
  id: string;
  email: string;
  fullName: string | null;
  role: string;
  unitIds: string[];
  totpEnabled: boolean;
  mustChangePassword: boolean;
};

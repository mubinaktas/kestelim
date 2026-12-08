import { NextResponse, type NextRequest } from 'next/server';
import { apiBaseUrl } from '@/lib/server/api';
import { adminApiPath } from '@/lib/server/admin-path';
import { errorResponse, readCookie } from '@/lib/server/session';

/**
 * Browser → panel server → `/api/v1/admin/*` (K-071). Adds the staff access token from the httpOnly cookie;
 * CSRF and token refresh already happened in `src/proxy.ts`. Bodies (JSON, multipart) and answers (JSON, CSV)
 * pass through unchanged; authorization stays on the API.
 */
async function forward(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const path = adminApiPath((await params).path);
  if (!path) return errorResponse(404, { code: 'NOT_FOUND' });
  const accessToken = readCookie(req, 'access');
  if (!accessToken) return errorResponse(401, { code: 'UNAUTHENTICATED' });

  const headers = new Headers({ authorization: `Bearer ${accessToken}`, accept: req.headers.get('accept') ?? 'application/json' });
  for (const h of ['content-type', 'idempotency-key', 'user-agent', 'x-forwarded-for', 'x-request-id']) {
    const v = req.headers.get(h);
    if (v) headers.set(h, v);
  }
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';

  let res: Response;
  try {
    res = await fetch(`${apiBaseUrl()}/api/v1/${path}${req.nextUrl.search}`, {
      method: req.method,
      headers,
      body: hasBody ? await req.arrayBuffer() : undefined,
      cache: 'no-store',
    });
  } catch {
    return errorResponse(502, { code: 'API_UNREACHABLE' });
  }

  const out = new NextResponse(res.status === 204 ? null : res.body, { status: res.status });
  for (const h of ['content-type', 'content-disposition', 'x-request-id', 'idempotent-replayed']) {
    const v = res.headers.get(h);
    if (v) out.headers.set(h, v);
  }
  out.headers.set('cache-control', 'no-store');
  return out;
}

export { forward as GET, forward as POST, forward as PATCH, forward as PUT, forward as DELETE };

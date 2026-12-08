import { NextResponse, type NextRequest } from 'next/server';
import { callApi } from '@/lib/server/api';
import { errorResponse, readCookie, readJson } from '@/lib/server/session';

/** New recovery codes (old ones stop working); needs a current TOTP code (K-030). */
export async function POST(req: NextRequest) {
  const accessToken = readCookie(req, 'access');
  if (!accessToken) return errorResponse(401, { code: 'UNAUTHENTICATED' });
  const body = await readJson<{ code?: unknown }>(req);
  if (typeof body?.code !== 'string') return errorResponse(400, { code: 'VALIDATION_FAILED' });
  const res = await callApi<{ recoveryCodes: string[] }>('admin/auth/totp/recovery-codes', {
    method: 'POST',
    body: { code: body.code.replace(/\s+/g, '') },
    accessToken,
    from: req,
  });
  if (!res.ok) return errorResponse(res.status, res.error);
  return NextResponse.json({ recoveryCodes: res.data.recoveryCodes }, { headers: { 'cache-control': 'no-store' } });
}

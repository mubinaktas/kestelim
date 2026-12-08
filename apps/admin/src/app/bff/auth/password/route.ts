import { NextResponse, type NextRequest } from 'next/server';
import { callApi } from '@/lib/server/api';
import { clearSession, errorResponse, readCookie, readJson } from '@/lib/server/session';

/** Password change; the API then logs out every panel session, so this one is cleared too (K-030). */
export async function POST(req: NextRequest) {
  const accessToken = readCookie(req, 'access');
  if (!accessToken) return errorResponse(401, { code: 'UNAUTHENTICATED' });
  const body = await readJson<{ currentPassword?: unknown; newPassword?: unknown }>(req);
  if (typeof body?.currentPassword !== 'string' || typeof body.newPassword !== 'string') return errorResponse(400, { code: 'VALIDATION_FAILED' });

  const res = await callApi('admin/auth/password', {
    method: 'POST',
    body: { currentPassword: body.currentPassword, newPassword: body.newPassword },
    accessToken,
    from: req,
  });
  if (!res.ok) return errorResponse(res.status, res.error);

  const out = new NextResponse(null, { status: 204 });
  clearSession(out);
  return out;
}

import { NextResponse, type NextRequest } from 'next/server';
import { callApi } from '@/lib/server/api';
import { clearSession, readCookie } from '@/lib/server/session';

/** Revokes the refresh token on the API (best effort) and always clears the browser's session cookies. */
export async function POST(req: NextRequest) {
  const refreshToken = readCookie(req, 'refresh');
  if (refreshToken) await callApi('admin/auth/logout', { method: 'POST', body: { refreshToken }, from: req });
  const out = new NextResponse(null, { status: 204 });
  clearSession(out);
  return out;
}

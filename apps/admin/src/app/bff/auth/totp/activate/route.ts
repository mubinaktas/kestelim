import { NextResponse, type NextRequest } from 'next/server';
import { callApi } from '@/lib/server/api';
import type { TokenPair } from '@/lib/session/cookies';
import { errorResponse, readCookie, readJson, setSession } from '@/lib/server/session';

/** First login: confirm the first code → 2FA on, session opens, recovery codes are passed through ONCE. */
export async function POST(req: NextRequest) {
  const challengeToken = readCookie(req, 'challenge');
  if (!challengeToken) return errorResponse(401, { code: 'CHALLENGE_INVALID' });
  const body = await readJson<{ code?: unknown }>(req);
  if (typeof body?.code !== 'string') return errorResponse(400, { code: 'VALIDATION_FAILED' });

  const res = await callApi<TokenPair & { recoveryCodes: string[] }>('admin/auth/totp/activate', {
    method: 'POST',
    body: { challengeToken, code: body.code.replace(/\s+/g, '') },
    from: req,
  });
  if (!res.ok) return errorResponse(res.status, res.error);

  const out = NextResponse.json({ recoveryCodes: res.data.recoveryCodes }, { headers: { 'cache-control': 'no-store' } });
  setSession(out, res.data);
  return out;
}

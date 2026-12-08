import { NextResponse, type NextRequest } from 'next/server';
import { callApi } from '@/lib/server/api';
import type { TokenPair } from '@/lib/session/cookies';
import { errorResponse, readCookie, readJson, setSession } from '@/lib/server/session';

/** Step 2: 6-digit TOTP code or one recovery code → session. */
export async function POST(req: NextRequest) {
  const challengeToken = readCookie(req, 'challenge');
  if (!challengeToken) return errorResponse(401, { code: 'CHALLENGE_INVALID' });
  const body = await readJson<{ code?: unknown; recoveryCode?: unknown }>(req);
  const code = typeof body?.code === 'string' ? body.code.replace(/\s+/g, '') : undefined;
  const recoveryCode = typeof body?.recoveryCode === 'string' ? body.recoveryCode.trim().toLowerCase() : undefined;
  if (!code === !recoveryCode) return errorResponse(400, { code: 'VALIDATION_FAILED' });

  const res = await callApi<TokenPair & { recoveryCodesLeft?: number }>('admin/auth/totp/verify', {
    method: 'POST',
    body: code ? { challengeToken, code } : { challengeToken, recoveryCode },
    from: req,
  });
  if (!res.ok) return errorResponse(res.status, res.error);

  const out = NextResponse.json({ recoveryCodesLeft: res.data.recoveryCodesLeft ?? null }, { headers: { 'cache-control': 'no-store' } });
  setSession(out, res.data);
  return out;
}

import { NextResponse, type NextRequest } from 'next/server';
import { callApi } from '@/lib/server/api';
import { errorResponse, readJson, setChallenge } from '@/lib/server/session';

type LoginStep = { next: 'TOTP_SETUP' | 'TOTP_VERIFY'; challengeToken: string; challengeExpiresIn: number };

/** Step 1: e-mail + password. The challenge token stays in an httpOnly cookie; the browser only learns the next step. */
export async function POST(req: NextRequest) {
  const body = await readJson<{ email?: unknown; password?: unknown }>(req);
  if (typeof body?.email !== 'string' || typeof body.password !== 'string') return errorResponse(400, { code: 'VALIDATION_FAILED' });

  const res = await callApi<LoginStep>('admin/auth/login', { method: 'POST', body: { email: body.email.trim(), password: body.password }, from: req });
  if (!res.ok) return errorResponse(res.status, res.error);

  const out = NextResponse.json({ next: res.data.next, challengeExpiresIn: res.data.challengeExpiresIn });
  setChallenge(out, res.data.challengeToken, res.data.challengeExpiresIn);
  return out;
}

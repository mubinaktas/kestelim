import { NextResponse, type NextRequest } from 'next/server';
import QRCode from 'qrcode';
import { callApi } from '@/lib/server/api';
import { errorResponse, readCookie } from '@/lib/server/session';

/** First login: authenticator secret + QR code (rendered here as SVG so no third-party QR service sees the secret). */
export async function POST(req: NextRequest) {
  const challengeToken = readCookie(req, 'challenge');
  if (!challengeToken) return errorResponse(401, { code: 'CHALLENGE_INVALID' });

  const res = await callApi<{ secret: string; otpauthUrl: string }>('admin/auth/totp/setup', { method: 'POST', body: { challengeToken }, from: req });
  if (!res.ok) return errorResponse(res.status, res.error);

  const qrSvg = await QRCode.toString(res.data.otpauthUrl, { type: 'svg', errorCorrectionLevel: 'M', margin: 2 });
  return NextResponse.json({ secret: res.data.secret, qrSvg }, { headers: { 'cache-control': 'no-store' } });
}

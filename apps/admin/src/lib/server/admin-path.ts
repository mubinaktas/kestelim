/**
 * Which API paths the browser may reach through `/bff/api/*` (K-071): only the staff endpoints under
 * `/api/v1/admin/`, never the login/session endpoints (those have their own routes that keep tokens in cookies).
 * Returns the encoded API path or null.
 */
export function adminApiPath(segments: readonly string[]): string | null {
  if (segments.length < 2 || segments[0] !== 'admin') return null;
  if (segments[1] === 'auth') return null;
  for (const s of segments) {
    if (!s || s === '.' || s === '..' || s.includes('/') || s.includes('\\')) return null;
  }
  return segments.map(encodeURIComponent).join('/');
}

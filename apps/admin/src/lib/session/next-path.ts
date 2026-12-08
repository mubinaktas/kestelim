/**
 * Where to go after login. Only same-site paths are allowed (`/x`), never `//evil.example` or
 * `https://…`, so a crafted login link cannot send staff to another site (open redirect).
 */
export function safeNextPath(raw: string | string[] | null | undefined, fallback = '/'): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback;
  if (/[\u0000-\u001f]/.test(value)) return fallback;
  if (value.startsWith('/login') || value.startsWith('/bff/')) return fallback;
  return value;
}

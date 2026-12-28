/**
 * What a page of the panel may load (K-277). Scripts run only with the nonce of this very answer, so text that slips into a page
 * cannot act for the signed-in member of staff. Pictures may come from any https address (photo store, municipality's sites).
 * Inline styles stay allowed: React writes the widths of the bars as style attributes. [secure] is false only on a developer's machine.
 */
export function contentSecurityPolicy(nonce: string, secure: boolean, dev = false): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https:${secure ? '' : ' http:'}`,
    // Films of a report come from the photo store.
    `media-src 'self' https:${secure ? '' : ' http:'}`,
    "font-src 'self'",
    `connect-src 'self'${dev ? ' ws:' : ''}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(secure ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}

export function newNonce(): string {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
}

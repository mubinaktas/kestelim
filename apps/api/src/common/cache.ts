/**
 * Cache-Control for public, read-only data that changes a few times a day (markets, contacts,
 * announcements). Clients and a CDN may reuse answers briefly; Express adds a weak ETag, so
 * revalidation costs a 304 (CLAUDE.md §11).
 */
export const PUBLIC_CACHE = 'public, max-age=300, stale-while-revalidate=600';

/** Home summary mixes several sources; keep it fresher. */
export const HOME_CACHE = 'public, max-age=60, stale-while-revalidate=300';

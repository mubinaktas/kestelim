import { Injectable, Logger } from '@nestjs/common';

/** Public read endpoints whose cached answers a content change makes stale (K-080). */
export type ContentArea = 'markets' | 'announcements' | 'emergency-contacts' | 'neighborhoods' | 'gallery';

/** API paths (under /api/v1) that serve each area; /home summarises all of them. */
export const CONTENT_PATHS: Record<ContentArea, readonly string[]> = {
  markets: ['/markets/today', '/markets/schedule', '/home'],
  announcements: ['/announcements', '/home'],
  'emergency-contacts': ['/emergency-contacts'],
  neighborhoods: ['/neighborhoods'],
  gallery: ['/gallery', '/home'],
};

/**
 * Invalidates cached public answers after a panel write. The API itself keeps no server-side
 * copy (the read endpoints query PostgreSQL), so origin answers are fresh at once; what can be
 * stale is a CDN / reverse-proxy copy (Cache-Control max-age 60–300 s). A CDN purge adapter
 * implements this port once hosting is chosen (K-009); until then the change is only logged.
 */
export abstract class ContentCacheInvalidator {
  abstract invalidate(area: ContentArea): Promise<void>;
}

@Injectable()
export class LoggingContentCacheInvalidator extends ContentCacheInvalidator {
  private readonly logger = new Logger('ContentCache');

  invalidate(area: ContentArea): Promise<void> {
    this.logger.log(`content changed: ${area} → ${CONTENT_PATHS[area].join(', ')}`);
    return Promise.resolve();
  }
}

/** Test double. */
export class RecordingContentCacheInvalidator extends ContentCacheInvalidator {
  readonly areas: ContentArea[] = [];
  invalidate(area: ContentArea): Promise<void> {
    this.areas.push(area);
    return Promise.resolve();
  }
}

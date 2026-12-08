export const PHARMACY_CONFIG = Symbol('PHARMACY_CONFIG');

export interface PharmacyConfig {
  /** Automatic reading of the source; off in production until written permission (K-018). */
  scraperEnabled: boolean;
  /** Fewer records than this on the whole Bursa page means the layout changed. */
  minTotalRecords: number;
  /** Older data is flagged to citizens as possibly out of date (CLAUDE.md §6.5). */
  staleAfterHours: number;
}

export const DEFAULT_MIN_TOTAL_RECORDS = 5;
export const DEFAULT_STALE_AFTER_HOURS = 24;

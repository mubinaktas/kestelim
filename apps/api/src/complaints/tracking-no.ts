/** Tracking numbers: KST-YYYY-NNNNNN (CLAUDE.md §4), e.g. KST-2026-000123. */
export const TRACKING_NO_PATTERN = /^KST-\d{4}-\d{6}$/;

export const MAX_SEQUENCE_PER_YEAR = 999_999;

export function formatTrackingNo(year: number, sequence: number): string {
  if (!Number.isInteger(sequence) || sequence < 1 || sequence > MAX_SEQUENCE_PER_YEAR) {
    throw new RangeError(`Tracking sequence out of range: ${sequence}`);
  }
  return `KST-${year}-${String(sequence).padStart(6, '0')}`;
}

export function isTrackingNo(text: string): boolean {
  return TRACKING_NO_PATTERN.test(text);
}

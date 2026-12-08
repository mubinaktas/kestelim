import { formatTrackingNo, isTrackingNo } from './tracking-no';

describe('tracking numbers', () => {
  it('formats KST-YYYY-NNNNNN', () => {
    expect(formatTrackingNo(2026, 123)).toBe('KST-2026-000123');
    expect(formatTrackingNo(2027, 999_999)).toBe('KST-2027-999999');
  });

  it('refuses sequences that do not fit six digits', () => {
    expect(() => formatTrackingNo(2026, 0)).toThrow(RangeError);
    expect(() => formatTrackingNo(2026, 1_000_000)).toThrow(RangeError);
  });

  it('recognises only well-formed numbers', () => {
    expect(isTrackingNo('KST-2026-000123')).toBe(true);
    expect(isTrackingNo('KST-2026-123')).toBe(false);
    expect(isTrackingNo("KST-2026-000123' OR 1=1")).toBe(false);
  });
});

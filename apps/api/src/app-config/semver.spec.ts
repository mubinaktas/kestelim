import { compareSemver, isSemver } from './semver';

describe('semver', () => {
  it('accepts only MAJOR.MINOR.PATCH', () => {
    expect(isSemver('0.1.0')).toBe(true);
    expect(isSemver('10.20.30')).toBe(true);
    expect(isSemver('1.0')).toBe(false);
    expect(isSemver('01.0.0')).toBe(false);
    expect(isSemver('1.0.0-beta')).toBe(false);
  });

  it('compares numerically, not as text', () => {
    expect(compareSemver('1.10.0', '1.9.0')).toBeGreaterThan(0);
    expect(compareSemver('1.2.3', '1.2.3')).toBe(0);
    expect(compareSemver('0.9.9', '1.0.0')).toBeLessThan(0);
  });
});

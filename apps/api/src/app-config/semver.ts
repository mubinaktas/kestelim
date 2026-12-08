/** Minimal "MAJOR.MINOR.PATCH" handling for app versions (no pre-release tags in store builds). */
const SEMVER = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;

export function isSemver(v: string): boolean {
  return SEMVER.test(v);
}

/** Negative if a < b, 0 if equal, positive if a > b. Both must be valid (see isSemver). */
export function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}

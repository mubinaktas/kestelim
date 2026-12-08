/**
 * Panel password policy (CLAUDE.md §8.2 "güçlü parola"), NIST SP 800-63B style: length first,
 * no forced periodic changes, block common and personal passwords. docs/KARARLAR.md K-030.
 */
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

export type PasswordViolation = 'TOO_SHORT' | 'TOO_LONG' | 'TOO_SIMPLE' | 'COMMON' | 'CONTAINS_PERSONAL_INFO';

/** A short local list; the frequent Turkish and global patterns. Extend, don't shrink. */
const COMMON = [
  'password',
  'parola',
  'sifre',
  'şifre',
  'qwerty',
  'asdfgh',
  'abc123',
  '123456',
  '111111',
  'letmein',
  'welcome',
  'admin',
  'kestel',
  'kestelim',
  'belediye',
  'bursa',
  'iloveyou',
  'galatasaray',
  'fenerbahce',
  'besiktas',
  'trabzonspor',
];

function classes(pw: string): number {
  return [/\p{Ll}/u, /\p{Lu}/u, /\d/, /[^\p{L}\d]/u].filter((r) => r.test(pw)).length;
}

function normalized(s: string): string {
  return s.toLocaleLowerCase('tr-TR').replace(/[^\p{L}\d]/gu, '');
}

export function checkPassword(pw: string, personal: { email?: string; fullName?: string | null } = {}): PasswordViolation[] {
  const v: PasswordViolation[] = [];
  const length = [...pw].length;
  if (length < PASSWORD_MIN_LENGTH) v.push('TOO_SHORT');
  if (length > PASSWORD_MAX_LENGTH) v.push('TOO_LONG');
  // Long passphrases may be all lower-case; shorter ones need variety.
  if (length < 16 && classes(pw) < 3) v.push('TOO_SIMPLE');
  if (new Set(pw).size < 5) v.push('TOO_SIMPLE');

  const n = normalized(pw);
  const stripped = n.replace(/\d+$/, '').replace(/^\d+/, '');
  if (COMMON.some((c) => stripped === normalized(c) || n.startsWith(normalized(c)) && n.length - normalized(c).length < 6)) {
    v.push('COMMON');
  }

  const tokens = [
    ...(personal.email ? [personal.email.split('@')[0]] : []),
    ...(personal.fullName ? personal.fullName.split(/\s+/) : []),
  ]
    .map(normalized)
    .filter((t) => t.length >= 3);
  if (tokens.some((t) => n.includes(t))) v.push('CONTAINS_PERSONAL_INFO');

  return [...new Set(v)];
}

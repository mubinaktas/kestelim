/**
 * Staff password rules (NIST SP 800-63B style): length over composition rules, no common or
 * account-derived passwords. Returns a reason code, or null when acceptable.
 */
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

const COMMON = new Set([
  '123456789012',
  '1234567890123',
  'qwertyuiop12',
  'password1234',
  'passwordpassword',
  'parola123456',
  'sifre1234567',
  'şifre1234567',
  'kestelim1234',
  'kestel123456',
  'belediye1234',
  'admin1234567',
  'administrator',
]);

export type PasswordProblem = 'TOO_SHORT' | 'TOO_LONG' | 'TOO_COMMON' | 'CONTAINS_ACCOUNT' | 'TOO_REPETITIVE';

export function checkPassword(password: string, email: string): PasswordProblem | null {
  const pw = password.normalize('NFKC');
  if ([...pw].length < PASSWORD_MIN_LENGTH) return 'TOO_SHORT';
  if ([...pw].length > PASSWORD_MAX_LENGTH) return 'TOO_LONG';
  const lower = pw.toLocaleLowerCase('tr-TR');
  if (COMMON.has(lower) || /^(.)\1+$/.test(lower)) return 'TOO_COMMON';
  if (new Set(lower).size < 5) return 'TOO_REPETITIVE';
  const local = email.split('@')[0]?.toLocaleLowerCase('tr-TR') ?? '';
  if (local.length >= 4 && lower.includes(local)) return 'CONTAINS_ACCOUNT';
  return null;
}

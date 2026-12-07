/**
 * Turkish mobile numbers only for OTP in v1 (docs/KARARLAR.md K-008).
 * Accepts common user input shapes and returns E.164 (+905XXXXXXXXX), or null.
 *
 *   "0532 123 45 67" | "532-123-4567" | "+90 (532) 123 45 67" | "905321234567"
 */
export function normalizeTrMobile(input: string): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/[\s\-().]/g, '').replace(/^\+/, '');
  if (!/^\d+$/.test(digits)) return null;

  let national: string;
  if (hasPlus || digits.startsWith('90')) {
    if (!digits.startsWith('90')) return null; // a non-Turkish country code
    national = digits.slice(2);
  } else if (digits.startsWith('0')) {
    national = digits.slice(1);
  } else {
    national = digits;
  }

  if (!/^5\d{9}$/.test(national)) return null;
  return `+90${national}`;
}

/** Masks all but the last two digits for logs (CLAUDE.md §10.2). */
export function maskPhone(phone: string): string {
  if (!phone) return '';
  const visible = phone.slice(-2);
  return `${'*'.repeat(Math.max(phone.length - 2, 0))}${visible}`;
}

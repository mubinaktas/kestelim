import { geoErrors } from '../common/geo';
import { isValidDate } from '../markets/market-day';

/** Pure rules for the local business directory (CLAUDE.md §6.7, docs/KARARLAR.md K-120). */

/**
 * Turkish landline / mobile ("0224 123 45 67", "+90 224 123 45 67", "(0224) 123-45-67") → "+90224…";
 * "444 12 34" short numbers stay as 7 digits. null = not a phone number.
 */
export function normalizeBusinessPhone(input: string): string | null {
  const digits = input.trim().replace(/[\s\-().]/g, '');
  if (!/^\+?\d+$/.test(digits)) return null;
  const plus = digits.startsWith('+');
  const d = plus ? digits.slice(1) : digits;
  if (/^444\d{4}$/.test(d) && !plus) return d;
  let national: string;
  if (plus || d.startsWith('90')) {
    if (!d.startsWith('90')) return null;
    national = d.slice(2);
  } else if (d.startsWith('0')) {
    national = d.slice(1);
  } else {
    national = d;
  }
  return /^[2-5]\d{9}$/.test(national) ? `+90${national}` : null;
}

export function websiteValid(url: string): boolean {
  try {
    const u = new URL(url);
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.');
  } catch {
    return false;
  }
}

export interface BusinessFields {
  name: string;
  address: string;
  phone: string | null;
  website: string | null;
  lat: number | null;
  lng: number | null;
  sourceNote: string;
  sourceCheckedOn: string;
}

/** Field names that are wrong, empty when fine. `today` is the Istanbul calendar day. */
export function businessErrors(b: BusinessFields, today: string): string[] {
  const errors: string[] = [];
  if (b.name.trim().length < 2) errors.push('name');
  if (b.address.trim().length < 5) errors.push('address');
  if (b.phone !== null && normalizeBusinessPhone(b.phone) === null) errors.push('phone');
  if (b.website !== null && !websiteValid(b.website)) errors.push('website');
  errors.push(...geoErrors(b.lat, b.lng));
  if (b.sourceNote.trim().length < 3) errors.push('sourceNote');
  if (!isValidDate(b.sourceCheckedOn) || b.sourceCheckedOn > today) errors.push('sourceCheckedOn');
  return errors;
}

/** Facts a visitor relies on: when one changes, the check date must be renewed (like muhtar details, K-080). */
export const CHECKED_FIELDS = ['phone', 'address', 'hoursText', 'website', 'name'] as const;

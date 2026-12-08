import { maskPhone } from './phone';

/**
 * Turkish phone numbers in free text: +90 532 123 45 67, 0532-123-4567, 05321234567, 905321234567.
 * Requires 10 national digits starting with 2-5 (landlines too) so ids and timestamps are not hit.
 */
const PHONE_IN_TEXT = /(?<![\d*])(?:\+?90[\s-]?|0)?\(?[2-5]\d{2}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(?!\d)/g;

/** Masks phone numbers inside any log text (CLAUDE.md §10.2: all but the last two digits). */
export function redactText(text: string): string {
  return text.replace(PHONE_IN_TEXT, (m) => maskPhone(m.replace(/[^\d+]/g, '')));
}

const SECRET_KEY = /pass(word)?|secret|token|otp|totp|code|recovery|authorization|cookie/i;
const PHONE_KEY = /phone/i;

/**
 * Deep copy safe for logs and audit diffs: secrets become "[REDACTED]", phone fields are masked,
 * phone numbers in strings are masked. Depth-limited to stay cheap.
 */
export function redactValue(value: unknown, depth = 0): unknown {
  if (depth > 6) return '[…]';
  if (typeof value === 'string') return redactText(value);
  if (Array.isArray(value)) return value.map((v) => redactValue(v, depth + 1));
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (SECRET_KEY.test(k)) out[k] = v == null ? v : '[REDACTED]';
      else if (PHONE_KEY.test(k) && typeof v === 'string') out[k] = maskPhone(v);
      else out[k] = redactValue(v, depth + 1);
    }
    return out;
  }
  return value;
}

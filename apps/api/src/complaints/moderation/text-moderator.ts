import { PROFANITY_PREFIXES, PROFANITY_WORDS } from './word-list.tr';

export type ModerationReason = 'PROFANITY' | 'PERSONAL_DATA';

export interface ModerationResult {
  flagged: boolean;
  reasons: ModerationReason[];
}

const FOLD: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', i̇: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '@': 'a', $: 's', '5': 's', '7': 't' };

/** Lower-case (Turkish rules), fold diacritics and leetspeak, collapse repeated letters ("orrrospu" → "orospu"). */
export function foldForMatching(text: string): string {
  return text
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]|i̇/g, (c) => FOLD[c] ?? c)
    .replace(/[0134@$57]/g, (c) => LEET[c] ?? c)
    .replace(/([a-z])\1+/g, '$1');
}

function hasProfanity(text: string): boolean {
  const words = foldForMatching(text).split(/[^a-z]+/).filter(Boolean);
  return words.some((w) => PROFANITY_WORDS.includes(w) || PROFANITY_PREFIXES.some((p) => w.startsWith(p)));
}

/** Turkish national id: 11 digits, first non-zero, two check digits. */
export function isValidTcKimlik(digits: string): boolean {
  if (!/^[1-9]\d{10}$/.test(digits)) return false;
  const d = [...digits].map(Number);
  const odd = d[0] + d[2] + d[4] + d[6] + d[8];
  const even = d[1] + d[3] + d[5] + d[7];
  const d10 = (((odd * 7 - even) % 10) + 10) % 10;
  const d11 = d.slice(0, 10).reduce((a, b) => a + b, 0) % 10;
  return d[9] === d10 && d[10] === d11;
}

const MOBILE = /(?:\+?90[\s.-]?|0)?\(?5\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}(?!\d)/;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const IBAN = /\bTR\s?\d{2}(?:\s?\d{4}){5}\s?\d{2}\b/i;
const ELEVEN_DIGITS = /(?<!\d)\d{11}(?!\d)/g;

function hasPersonalData(text: string): boolean {
  if (MOBILE.test(text) || EMAIL.test(text) || IBAN.test(text)) return true;
  return [...text.matchAll(ELEVEN_DIGITS)].some((m) => isValidTcKimlik(m[0]));
}

/**
 * Pre-check of citizen text (CLAUDE.md §6.4): insults and personal data (mobile numbers, e-mail,
 * IBAN, valid TC kimlik numbers) are flagged for a moderator before the unit sees the complaint.
 * It never rejects on its own; the citizen gets a polite warning and can edit before sending.
 */
export function moderateText(...parts: (string | null | undefined)[]): ModerationResult {
  const text = parts.filter(Boolean).join('\n');
  const reasons: ModerationReason[] = [];
  if (hasProfanity(text)) reasons.push('PROFANITY');
  if (hasPersonalData(text)) reasons.push('PERSONAL_DATA');
  return { flagged: reasons.length > 0, reasons };
}

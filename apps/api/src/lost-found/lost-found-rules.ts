/**
 * Pure rules for the lost & found board (CLAUDE.md §6.7, docs/KARARLAR.md K-088). No I/O.
 */
import { addDays, isValidDate } from '../markets/market-day';
import { moderateText } from '../complaints/moderation/text-moderator';
import { normalizeTrMobile } from '../common/phone';

export const LOST_FOUND_TTL_DAYS = 60;
/** Open (waiting for review or published) posts one account may have at the same time. */
export const MAX_OPEN_POSTS_PER_USER = 5;
export const MAX_PHOTOS_PER_POST = 3;
/** The event ("kaybettim / buldum") may be at most this many days in the past. */
export const MAX_EVENT_AGE_DAYS = 60;

/** Distinct citizen reports that take a published post off the board until a moderator looks (K-126). */
export const REPORTS_TO_HOLD = 3;
/** Reports one account may file in 24 hours (keeps "bildir" from being used to harass posters). */
export const MAX_REPORTS_PER_DAY = 10;
export const REPORT_REASONS = ['SPAM', 'SCAM', 'OFFENSIVE', 'PERSONAL_DATA', 'OTHER'] as const;
/** Added to moderationReasons when reports hold a post (next to PROFANITY / PERSONAL_DATA of the text check). */
export const REPORTED = 'REPORTED';

export const CATEGORIES = ['PET', 'DOCUMENT', 'KEYS', 'PHONE', 'WALLET', 'BAG', 'JEWELRY', 'CLOTHING', 'OTHER'] as const;
export type LostFoundCategory = (typeof CATEGORIES)[number];

/** Date strings are Istanbul calendar days (YYYY-MM-DD), compared as text. */
export function eventDateValid(eventDate: string, today: string): boolean {
  return isValidDate(eventDate) && eventDate <= today && eventDate >= addDays(today, -MAX_EVENT_AGE_DAYS);
}

export function expiryFrom(now: Date): Date {
  return new Date(now.getTime() + LOST_FOUND_TTL_DAYS * 86_400_000);
}

/** Phone is optional; when given it must be a Turkish mobile number. */
export function contactPhone(input: string | undefined | null): { phone: string | null } | 'INVALID' {
  if (input === undefined || input === null || input.trim() === '') return { phone: null };
  const phone = normalizeTrMobile(input);
  return phone ? { phone } : 'INVALID';
}

/**
 * Text pre-check. Insults and personal data (a TC kimlik number on a found ID card, a stranger's
 * number, …) hold the post for a moderator; a phone number typed into the free text is flagged too —
 * contact goes through the dedicated field that only signed-in citizens can read.
 */
export function holdReasons(...parts: (string | null | undefined)[]): string[] {
  return moderateText(...parts).reasons;
}

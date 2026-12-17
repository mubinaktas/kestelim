import { moderateText } from '../complaints/moderation/text-moderator';
import { isValidDate } from '../markets/market-day';

/** Pure rules for obituary notices (CLAUDE.md §6.7, docs/KARARLAR.md K-121). */

const DAY = 86_400_000;
/** A notice never stays up longer than this. */
export const MAX_PUBLIC_DAYS = 14;
/** The notice stays up this long after the funeral (condolence days). */
export const DAYS_AFTER_FUNERAL = 3;
/** Without a funeral time (not yet known) a notice stays up this long. */
export const DAYS_WITHOUT_FUNERAL = 7;
export const FEATURE_KEY = 'obituaries';

/** When a notice published at `publishedAt` is taken down by itself. */
export function expiryOf(funeralAt: Date | null, publishedAt: Date): Date {
  const cap = publishedAt.getTime() + MAX_PUBLIC_DAYS * DAY;
  const wanted = funeralAt ? funeralAt.getTime() + DAYS_AFTER_FUNERAL * DAY : publishedAt.getTime() + DAYS_WITHOUT_FUNERAL * DAY;
  // Already-past funeral (late entry): still at least one day so the notice is not born expired.
  return new Date(Math.max(Math.min(wanted, cap), publishedAt.getTime() + DAY));
}

/**
 * Free-text fields may not carry contact details (phone, e-mail, IBAN, TC no) or insults: the family's
 * private details do not belong on a public board. Returns the field names that were flagged.
 */
export function textFieldErrors(fields: Record<string, string | null | undefined>): string[] {
  return Object.entries(fields)
    .filter(([, v]) => !!v && moderateText(v).flagged)
    .map(([k]) => k);
}

export interface NoticeFacts {
  deceasedName: string;
  birthYear: number | null;
  familyConsentNote: string;
  familyConsentOn: string;
}

/** Field names that are wrong; `today` is the Istanbul calendar day, `year` its year. */
export function noticeErrors(n: NoticeFacts, today: string): string[] {
  const errors: string[] = [];
  if (n.deceasedName.trim().length < 3) errors.push('deceasedName');
  const year = Number(today.slice(0, 4));
  if (n.birthYear !== null && (n.birthYear < year - 120 || n.birthYear > year)) errors.push('birthYear');
  if (n.familyConsentNote.trim().length < 3) errors.push('familyConsentNote');
  if (!isValidDate(n.familyConsentOn) || n.familyConsentOn > today) errors.push('familyConsentOn');
  return errors;
}

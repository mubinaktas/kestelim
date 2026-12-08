/**
 * Strong Turkish profanity, ASCII-folded (ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u), lower-case, with repeated
 * letters collapsed ("yarrak" → "yarak") — the same normalisation the text goes through.
 * Deliberately short and strong-only: a match does not reject the complaint, it only holds it
 * for a human moderator, and over-flagging would delay real complaints (docs/KARARLAR.md K-042).
 * The municipality may extend it; keep it reviewed by a person, not generated.
 */

/** Must match a whole word (short roots that are prefixes of innocent words, e.g. "sik" ⊂ "sikayet"). */
export const PROFANITY_WORDS: readonly string[] = ['amk', 'aq', 'oc', 'pic', 'sik', 'got', 'ibne', 'yarak'];

/** Match at the start of a word (long, unambiguous roots and their inflections). */
export const PROFANITY_PREFIXES: readonly string[] = [
  'orospu',
  'pezevenk',
  'serefsiz',
  'kahpe',
  'siktir',
  'sikerim',
  'sikeyim',
  'sikik',
  'yarag',
  'gavat',
  'pust',
];

import { contactPhone, eventDateValid, expiryFrom, holdReasons, LOST_FOUND_TTL_DAYS } from './lost-found-rules';

describe('lost & found rules', () => {
  it('accepts today and up to 60 days back, not the future or older', () => {
    expect(eventDateValid('2026-12-17', '2026-12-17')).toBe(true);
    expect(eventDateValid('2026-10-18', '2026-12-17')).toBe(true);
    expect(eventDateValid('2026-10-17', '2026-12-17')).toBe(false);
    expect(eventDateValid('2026-12-18', '2026-12-17')).toBe(false);
    expect(eventDateValid('2026-02-30', '2026-12-17')).toBe(false);
    expect(eventDateValid('garbage', '2026-12-17')).toBe(false);
  });

  it('expires after the TTL', () => {
    const now = new Date('2026-12-17T10:00:00Z');
    expect(+expiryFrom(now) - +now).toBe(LOST_FOUND_TTL_DAYS * 86_400_000);
  });

  it('normalizes the optional contact phone', () => {
    expect(contactPhone(undefined)).toEqual({ phone: null });
    expect(contactPhone('  ')).toEqual({ phone: null });
    expect(contactPhone('0532 123 45 67')).toEqual({ phone: '+905321234567' });
    expect(contactPhone('12345')).toBe('INVALID');
  });

  it('holds posts with personal data or insults, lets clean text through', () => {
    expect(holdReasons('Siyah cüzdan', 'Kestel çarşısında kayboldu')).toEqual([]);
    expect(holdReasons('Cüzdan', 'beni arayın 0532 123 45 67')).toContain('PERSONAL_DATA');
    expect(holdReasons('Kimlik bulundu', 'TC 10000000146')).toContain('PERSONAL_DATA');
  });
});

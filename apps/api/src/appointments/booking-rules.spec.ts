import { DEFAULT_BOOKING_RULES, parseBookingRules, validateBookingRules } from './booking-rules';
import { generateAppointmentCode, parseQrPayload, qrPayload } from './appointment-code';

describe('booking rules', () => {
  it('falls back to defaults for missing, unknown or invalid values', () => {
    expect(parseBookingRules(null)).toEqual(DEFAULT_BOOKING_RULES);
    expect(parseBookingRules({ maxPerDay: 3, cancelMinMinutes: -5, bookAheadDays: 2.5, foo: 1 })).toEqual({
      ...DEFAULT_BOOKING_RULES,
      maxPerDay: 3,
    });
  });

  it('validates admin input', () => {
    expect(validateBookingRules({ maxPerDay: 3 })).toEqual([]);
    expect(validateBookingRules({ maxPerDay: 0, nope: 1 })).toHaveLength(2);
  });
});

describe('appointment code and QR payload', () => {
  it('uses only unambiguous characters', () => {
    for (let i = 0; i < 200; i++) expect(generateAppointmentCode()).toMatch(/^[ACDEFGHJKMNPQRTUVWXY34679]{6}$/);
  });

  it('round-trips the QR payload and rejects anything else', () => {
    const id = '0193a1b2-0000-7000-8000-000000000001';
    expect(parseQrPayload(qrPayload(id, 'ACD347'))).toEqual({ appointmentId: id, code: 'ACD347' });
    expect(parseQrPayload('https://evil.example')).toBeNull();
  });
});

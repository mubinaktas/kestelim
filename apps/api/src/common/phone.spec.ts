import { maskPhone, normalizeTrMobile } from './phone';

describe('normalizeTrMobile', () => {
  it.each([
    ['05321234567', '+905321234567'],
    ['0532 123 45 67', '+905321234567'],
    ['532-123-4567', '+905321234567'],
    ['5321234567', '+905321234567'],
    ['+90 (532) 123 45 67', '+905321234567'],
    ['905321234567', '+905321234567'],
    ['  +905051234567 ', '+905051234567'],
  ])('accepts %p', (input, expected) => {
    expect(normalizeTrMobile(input)).toBe(expected);
  });

  it.each([
    [''],
    ['abc'],
    ['0224 123 45 67'], // landline (Bursa) — OTP needs a mobile line
    ['+44 7911 123456'], // foreign number
    ['053212345678'], // too long
    ['0532123456'], // too short
    ['+1 5321234567'],
    ['0532 123 45 6x'],
  ])('rejects %p', (input) => {
    expect(normalizeTrMobile(input)).toBeNull();
  });
});

describe('maskPhone', () => {
  it('keeps only the last two digits visible', () => {
    expect(maskPhone('+905321234567')).toBe('***********67');
  });
});

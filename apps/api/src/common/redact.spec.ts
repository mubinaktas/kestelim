import { redactText, redactValue } from './redact';

describe('redactText (CLAUDE.md §10.2 phone masking in logs)', () => {
  it.each([
    ['login ok phone=+905321234567', 'login ok phone=***********67'],
    ['call 0532 123 45 67 now', 'call *********67 now'],
    ['to 532-123-4567.', 'to ********67.'],
    ['landline 0224 373 00 00', 'landline *********00'],
  ])('%s', (input, expected) => {
    expect(redactText(input)).toBe(expected);
  });

  it('leaves ids, dates and already-masked numbers alone', () => {
    const text = 'request 0193a1b2-0000-7000-8000-000000000001 at 2026-12-07T09:00:00Z to=***********67 n=12345';
    expect(redactText(text)).toBe(text);
  });
});

describe('redactValue', () => {
  it('drops secrets, masks phone fields and phones in text, recursively', () => {
    expect(
      redactValue({
        email: 'a@b.c',
        password: 'S3cret!!',
        totpCode: '123456',
        refreshToken: 'abc',
        phoneE164: '+905321234567',
        nested: { note: 'beni 05321234567 numarasından arayın', recoveryCodes: ['x'] },
        list: [{ newPassword: 'x' }],
        nothing: null,
      }),
    ).toEqual({
      email: 'a@b.c',
      password: '[REDACTED]',
      totpCode: '[REDACTED]',
      refreshToken: '[REDACTED]',
      phoneE164: '***********67',
      nested: { note: 'beni *********67 numarasından arayın', recoveryCodes: '[REDACTED]' },
      list: [{ newPassword: '[REDACTED]' }],
      nothing: null,
    });
  });
});

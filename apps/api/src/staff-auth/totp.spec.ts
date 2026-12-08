import { base32Decode, base32Encode, generateTotpSecret, otpauthUrl, timeStep, totpAt, verifyTotp } from './totp';

// RFC 6238 Appendix B, SHA-1 seed "12345678901234567890" (last 6 of the 8-digit values).
const RFC_SECRET = base32Encode(Buffer.from('12345678901234567890'));

describe('TOTP (RFC 6238)', () => {
  it('encodes the RFC seed as the well-known base32 string', () => {
    expect(RFC_SECRET).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    expect(base32Decode(RFC_SECRET).toString()).toBe('12345678901234567890');
  });

  it.each([
    [59, '287082'],
    [1111111109, '081804'],
    [1111111111, '050471'],
    [1234567890, '005924'],
    [2000000000, '279037'],
    [20000000000, '353130'],
  ])('T=%s → %s', (t, code) => {
    expect(totpAt(RFC_SECRET, timeStep(new Date(t * 1000)))).toBe(code);
  });

  it('accepts ±1 step of clock drift, not more', () => {
    const at = new Date(1234567890_000);
    const step = timeStep(at);
    expect(verifyTotp(RFC_SECRET, totpAt(RFC_SECRET, step - 1), at, null)).toBe(step - 1);
    expect(verifyTotp(RFC_SECRET, totpAt(RFC_SECRET, step + 1), at, null)).toBe(step + 1);
    expect(verifyTotp(RFC_SECRET, totpAt(RFC_SECRET, step - 2), at, null)).toBeNull();
  });

  it('refuses a code from an already used step (replay)', () => {
    const at = new Date(1234567890_000);
    const step = timeStep(at);
    const code = totpAt(RFC_SECRET, step);
    expect(verifyTotp(RFC_SECRET, code, at, step - 1)).toBe(step);
    expect(verifyTotp(RFC_SECRET, code, at, step)).toBeNull();
  });

  it('rejects malformed codes', () => {
    expect(verifyTotp(RFC_SECRET, '12345', new Date(), null)).toBeNull();
    expect(verifyTotp(RFC_SECRET, 'abcdef', new Date(), null)).toBeNull();
  });

  it('generates 160-bit secrets and a standard otpauth URL', () => {
    const s = generateTotpSecret();
    expect(base32Decode(s)).toHaveLength(20);
    expect(otpauthUrl(s, 'a@b.org', 'KESTELIM Panel')).toBe(
      `otpauth://totp/KESTELIM%20Panel%3Aa%40b.org?secret=${s}&issuer=KESTELIM+Panel&algorithm=SHA1&digits=6&period=30`,
    );
  });
});

import { randomBytes } from 'node:crypto';
import { SecretBox } from '../../common/secret-box';
import { PasswordHasher } from './password-hasher';
import { checkPassword } from './password-policy';
import { base32Decode, base32Encode, hotp, otpauthUri, timeStep, verifyTotp } from './totp';

// Cheap parameters keep the suite fast; production uses PRODUCTION_SCRYPT.
const FAST = { N: 2 ** 10, r: 8, p: 1 };

describe('PasswordHasher (scrypt)', () => {
  const hasher = new PasswordHasher(FAST);

  it('verifies the right password and rejects others', async () => {
    const stored = await hasher.hash('uzun ve tahmin edilmez parola');
    expect(stored).toMatch(/^scrypt\$1024\$8\$1\$[\w-]+\$[\w-]+$/);
    await expect(hasher.verify('uzun ve tahmin edilmez parola', stored)).resolves.toBe(true);
    await expect(hasher.verify('uzun ve tahmin edilmez parolA', stored)).resolves.toBe(false);
  });

  it('salts every hash', async () => {
    expect(await hasher.hash('aynı parola aynı parola')).not.toBe(await hasher.hash('aynı parola aynı parola'));
  });

  it('rejects malformed stored values instead of throwing', async () => {
    await expect(hasher.verify('x', 'plain-text')).resolves.toBe(false);
    await expect(hasher.verify('x', 'scrypt$a$b$c$d$e')).resolves.toBe(false);
  });

  it('asks for a rehash when parameters were raised', async () => {
    const old = await hasher.hash('uzun ve tahmin edilmez parola');
    expect(new PasswordHasher({ N: 2 ** 11, r: 8, p: 1 }).needsRehash(old)).toBe(true);
    expect(hasher.needsRehash(old)).toBe(false);
  });
});

describe('password policy', () => {
  it.each([
    ['kısa', 'TOO_SHORT'],
    ['password1234', 'TOO_COMMON'],
    ['aaaaaaaaaaaaaaa', 'TOO_COMMON'],
    ['abababababababab', 'TOO_REPETITIVE'],
    ['ayse.yilmaz-2026!', 'CONTAINS_ACCOUNT'],
  ])('rejects %s', (pw, problem) => {
    expect(checkPassword(pw, 'ayse.yilmaz@example.test')).toBe(problem);
  });

  it('accepts a long passphrase', () => {
    expect(checkPassword('kestel dağları sabah sisli', 'ayse.yilmaz@example.test')).toBeNull();
  });
});

describe('TOTP (RFC 6238)', () => {
  // RFC 6238 appendix B, SHA-1 seed "12345678901234567890", 8 digits.
  const rfcSeed = Buffer.from('12345678901234567890');
  it.each([
    [59, '94287082'],
    [1111111109, '07081804'],
    [1234567890, '89005924'],
    [2000000000, '69279037'],
  ])('matches the RFC test vector at t=%i', (seconds, expected) => {
    expect(hotp(rfcSeed, timeStep(new Date(seconds * 1000)), 8)).toBe(expected);
  });

  it('round-trips base32', () => {
    const buf = randomBytes(20);
    expect(base32Decode(base32Encode(buf)).equals(buf)).toBe(true);
    expect(base32Encode(Buffer.from('foobar'))).toBe('MZXW6YTBOI');
  });

  it('accepts the current code and one step of clock drift, and returns the step', () => {
    const secret = base32Encode(rfcSeed);
    const at = new Date(1_765_000_000_000);
    const step = timeStep(at);
    const code = (s: number) => hotp(rfcSeed, s);
    expect(verifyTotp(secret, code(step), at)).toBe(step);
    expect(verifyTotp(secret, code(step - 1), at)).toBe(step - 1);
    expect(verifyTotp(secret, code(step + 1), at)).toBe(step + 1);
    expect(verifyTotp(secret, code(step - 2), at)).toBeNull();
    expect(verifyTotp(secret, '12345', at)).toBeNull();
    expect(verifyTotp(secret, 'abcdef', at)).toBeNull();
  });

  it('builds an otpauth URI authenticator apps understand', () => {
    expect(otpauthUri('JBSWY3DPEHPK3PXP', 'ayse@example.test')).toBe(
      'otpauth://totp/KESTELIM%3Aayse%40example.test?secret=JBSWY3DPEHPK3PXP&issuer=KESTELIM&algorithm=SHA1&digits=6&period=30',
    );
  });
});

describe('SecretBox (AES-256-GCM)', () => {
  const box = new SecretBox(randomBytes(32).toString('base64'));

  it('opens what it sealed for the same context', () => {
    const sealed = box.seal('JBSWY3DPEHPK3PXP', 'user-1');
    expect(sealed.startsWith('v1.')).toBe(true);
    expect(sealed).not.toContain('JBSWY3DPEHPK3PXP');
    expect(box.open(sealed, 'user-1')).toBe('JBSWY3DPEHPK3PXP');
  });

  it('refuses another context, a tampered value or another key', () => {
    const sealed = box.seal('JBSWY3DPEHPK3PXP', 'user-1');
    expect(() => box.open(sealed, 'user-2')).toThrow();
    const parts = sealed.split('.');
    parts[3] = Buffer.from('tampered').toString('base64url');
    expect(() => box.open(parts.join('.'), 'user-1')).toThrow();
    expect(() => new SecretBox(randomBytes(32).toString('base64')).open(sealed, 'user-1')).toThrow();
  });

  it('rejects a key of the wrong size', () => {
    expect(() => new SecretBox(randomBytes(16).toString('base64'))).toThrow(/32 bytes/);
  });
});

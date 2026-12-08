import { randomBytes, scrypt as scryptCb, ScryptOptions, timingSafeEqual } from 'node:crypto';

function scrypt(password: string, salt: Buffer, keylen: number, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(password, salt, keylen, options, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export interface ScryptParams {
  /** CPU/memory cost, power of two. */
  N: number;
  r: number;
  p: number;
}

/** OWASP Password Storage Cheat Sheet minimum for scrypt (2^17, 8, 1): ~128 MiB per hash. */
export const PRODUCTION_SCRYPT: ScryptParams = { N: 2 ** 17, r: 8, p: 1 };

const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

/**
 * scrypt password hashes from node:crypto (no native dependency). Stored as
 * `scrypt$N$r$p$salt$hash` (base64url) so parameters can be raised later and old hashes still verify.
 */
export class PasswordHasher {
  constructor(private readonly params: ScryptParams = PRODUCTION_SCRYPT) {}

  async hash(password: string): Promise<string> {
    const { N, r, p } = this.params;
    const salt = randomBytes(SALT_LENGTH);
    const key = await scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, { N, r, p, maxmem: this.maxmem(N, r) });
    return ['scrypt', N, r, p, salt.toString('base64url'), key.toString('base64url')].join('$');
  }

  async verify(password: string, stored: string): Promise<boolean> {
    const parts = stored.split('$');
    if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
    const [N, r, p] = parts.slice(1, 4).map(Number);
    if (![N, r, p].every((n) => Number.isInteger(n) && n > 0)) return false;
    const salt = Buffer.from(parts[4], 'base64url');
    const expected = Buffer.from(parts[5], 'base64url');
    const key = await scrypt(password.normalize('NFKC'), salt, expected.length, { N, r, p, maxmem: this.maxmem(N, r) });
    return key.length === expected.length && timingSafeEqual(key, expected);
  }

  /** True when the stored hash uses weaker parameters than the current ones (rehash on login). */
  needsRehash(stored: string): boolean {
    const [, N, r, p] = stored.split('$').map(Number);
    return N < this.params.N || r < this.params.r || p < this.params.p;
  }

  private maxmem(N: number, r: number): number {
    return 128 * N * r * 2;
  }
}

/** A hash of a random password, verified when the e-mail is unknown so timing does not reveal it. */
export async function dummyHash(hasher: PasswordHasher): Promise<string> {
  return hasher.hash(randomBytes(24).toString('base64url'));
}

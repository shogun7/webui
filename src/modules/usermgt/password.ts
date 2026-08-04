/**
 * @module usermgt/password
 * Portable scrypt password hashing for Workers / Node.
 */

import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const KEY_LEN = 64;
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;

const DUMMY_HASH =
  'scrypt$00000000000000000000000000000000$00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000';

export function hashPassword(password: string): string {
  if (password.length < 8 || password.length > 128) {
    throw new Error('Password must be 8–128 characters');
  }
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P
  }).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  const target = stored && stored.startsWith('scrypt$') ? stored : DUMMY_HASH;
  const parts = target.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hash] = parts;
  if (!salt || !hash || salt.length < 16 || hash.length < 32) return false;

  try {
    const computed = scryptSync(password, salt, KEY_LEN, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P
    });
    const expected = Buffer.from(hash, 'hex');
    if (computed.length !== expected.length) return false;
    const match = timingSafeEqual(computed, expected);
    if (!stored || !stored.startsWith('scrypt$')) return false;
    return match;
  } catch {
    return false;
  }
}

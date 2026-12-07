import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Hash kata sandi untuk AUTH MOCK (tanpa Supabase).
 * Catatan: sha256 tanpa salt hanya untuk data demo lokal. Setelah Supabase Auth
 * aktif, verifikasi kata sandi sepenuhnya ditangani Supabase (bcrypt).
 */
export function hashPassword(password: string): string {
  return createHash('sha256').update(password, 'utf8').digest('hex');
}

export function verifyPassword(password: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashPassword(password), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function randomId(): string {
  return randomBytes(16).toString('hex');
}

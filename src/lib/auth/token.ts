import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Tanda tangan token sesi (HMAC-SHA256). Murni kripto, tanpa dependensi Next,
 * supaya bisa diuji unit dan dipakai server action.
 */
/**
 * Rahasia penanda tangan cookie sesi mock.
 *
 * Tidak ada nilai bawaan: produksi wajib mengisi `AUTH_SECRET` (minimal 32
 * karakter, divalidasi `lib/env.ts`). Di luar produksi, nilai acak per-proses
 * dipakai supaya cookie dev tidak bisa dipalsukan dan tidak ada rahasia
 * hardcoded yang ikut ter-commit.
 */
let ephemeralDevSecret: string | null = null;

function authSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured) return configured;

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'AUTH_SECRET wajib diisi di produksi (minimal 32 karakter). Buat dengan: openssl rand -base64 48.',
    );
  }

  // Development/test: rahasia acak per-proses, bukan konstanta yang bisa ditebak.
  if (!ephemeralDevSecret) {
    ephemeralDevSecret = randomBytes(32).toString('hex');
  }
  return ephemeralDevSecret;
}

function sign(value: string): string {
  return createHmac('sha256', authSecret()).update(value).digest('hex');
}

export function createSessionToken(userId: string): string {
  return `${userId}.${sign(userId)}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const separator = token.lastIndexOf('.');
  if (separator <= 0) return null;
  const userId = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  const expected = sign(userId);
  const a = Buffer.from(signature, 'hex');
  const b = Buffer.from(expected, 'hex');
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return userId;
}

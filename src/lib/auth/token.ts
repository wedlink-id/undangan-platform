import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Tanda tangan token sesi (HMAC-SHA256). Murni kripto, tanpa dependensi Next,
 * supaya bisa diuji unit dan dipakai server action.
 */
function authSecret(): string {
  return process.env.AUTH_SECRET ?? 'dev-only-auth-secret-change-me';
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

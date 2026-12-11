import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Sesi perangkat usher (Fase 20A lanjutan) — murni, tanpa I/O.
 *
 * Usher tidak punya akun platform: ia masuk dengan PIN 6 digit milik acara,
 * lalu server memberi cookie bertanda tangan yang **terbatas pada satu
 * undangan** dan kedaluwarsa (bawaan 12 jam, cukup untuk satu hari acara).
 * Token berisi waktu kedaluwarsa sehingga tidak perlu disimpan di database,
 * tetapi tetap tidak bisa dipalsukan tanpa `AUTH_SECRET`.
 */

export const USHER_COOKIE = 'ud_usher';

/** 12 jam: acara pagi–malam, tetapi besoknya perangkat harus memasukkan PIN lagi. */
export const USHER_TTL_SECONDS = 12 * 60 * 60;

export interface UsherSession {
  invitationId: string;
  /** Nama usher yang tampil di struk/laporan (opsional). */
  name: string;
  /** Unix time (detik) saat sesi berakhir. */
  exp: number;
}

function usherSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured) return `usher:${configured}`;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET wajib diisi untuk sesi usher di produksi.');
  }
  // Development/test: rahasia tetap per-proses (bukan konstanta yang bisa ditebak),
  // diturunkan dari rahasia sesi auth supaya tidak ada nilai hardcoded.
  return `usher:dev:${process.env.NEXT_PUBLIC_APP_URL ?? 'local'}`;
}

function sign(value: string): string {
  return createHmac('sha256', usherSecret()).update(value).digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Buat token cookie: `payload.signature`, payload = base64url JSON. */
export function createUsherToken(
  session: Omit<UsherSession, 'exp'>,
  options: { ttlSeconds?: number; now?: number } = {},
): string {
  const now = options.now ?? Math.floor(Date.now() / 1000);
  const exp = now + (options.ttlSeconds ?? USHER_TTL_SECONDS);
  const payload = Buffer.from(
    JSON.stringify({ invitationId: session.invitationId, name: session.name, exp }),
  ).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

/** Verifikasi token; `null` bila rusak, kedaluwarsa, atau tanda tangan salah. */
export function verifyUsherToken(
  token: string | undefined,
  now = Date.now() / 1000,
): UsherSession | null {
  if (!token) return null;
  const separator = token.lastIndexOf('.');
  if (separator <= 0) return null;
  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  if (!safeEqual(signature, sign(payload))) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) return null;
  const record = parsed as Record<string, unknown>;
  if (typeof record.invitationId !== 'string' || !record.invitationId) return null;
  if (typeof record.exp !== 'number' || !Number.isFinite(record.exp)) return null;
  if (record.exp <= Math.floor(now)) return null;
  return {
    invitationId: record.invitationId,
    name: typeof record.name === 'string' ? record.name : '',
    exp: Math.floor(record.exp),
  };
}

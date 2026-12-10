/**
 * Cloudflare Turnstile (Fase 25B lanjutan).
 *
 * Aktif hanya bila KEDUA kunci tersedia:
 * - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (widget di klien, aman dilihat publik)
 * - `TURNSTILE_SECRET_KEY` (verifikasi di server, rahasia)
 *
 * Tanpa keduanya, onboarding tetap aman memakai honeypot + rate limit
 * per IP/email — jadi lingkungan lokal dan CI tidak butuh akun Cloudflare.
 */

export const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
export const TURNSTILE_FIELD = 'cf-turnstile-response';
const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export function turnstileSiteKey(): string | null {
  const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  return key ? key : null;
}

/** Kunci secret hanya boleh dibaca di server. */
function turnstileSecret(): string | null {
  const key = process.env.TURNSTILE_SECRET_KEY?.trim();
  return key ? key : null;
}

/** Captcha dipakai hanya bila widget dan verifikasi sama-sama siap. */
export function isTurnstileEnabled(): boolean {
  return Boolean(turnstileSiteKey() && turnstileSecret());
}

export interface TurnstileVerdict {
  ok: boolean;
  /** Kode galat Cloudflare (mis. `invalid-input-response`) untuk log. */
  reason?: string;
}

/** Bentuk respons siteverify yang kita pakai; field lain diabaikan. */
export function parseTurnstileResponse(payload: unknown): TurnstileVerdict {
  if (!payload || typeof payload !== 'object') return { ok: false, reason: 'respons-tidak-valid' };
  const record = payload as { success?: unknown; 'error-codes'?: unknown };
  if (record.success === true) return { ok: true };
  const codes = Array.isArray(record['error-codes']) ? record['error-codes'] : [];
  const first = codes.find((code): code is string => typeof code === 'string');
  return { ok: false, reason: first ?? 'verifikasi-gagal' };
}

/**
 * Verifikasi token dari form. Kegagalan jaringan diperlakukan sebagai gagal
 * (fail-closed) supaya captcha tidak bisa dilewati dengan memutus koneksi.
 */
export async function verifyTurnstile(
  token: string | null | undefined,
  remoteIp?: string,
): Promise<TurnstileVerdict> {
  const secret = turnstileSecret();
  if (!secret) return { ok: true }; // captcha tidak aktif
  if (!token) return { ok: false, reason: 'token-kosong' };

  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp && remoteIp !== 'unknown') body.set('remoteip', remoteIp);

  try {
    const response = await fetch(VERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
      cache: 'no-store',
    });
    if (!response.ok) return { ok: false, reason: `http-${response.status}` };
    return parseTurnstileResponse(await response.json());
  } catch {
    return { ok: false, reason: 'jaringan-gagal' };
  }
}

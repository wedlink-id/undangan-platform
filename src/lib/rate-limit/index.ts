import { headers } from 'next/headers';
import { memoryRateLimit, type RateLimitResult } from '@/lib/rate-limit/memory';
import { upstashRateLimit } from '@/lib/rate-limit/upstash';

export type { RateLimitResult };

export type RateLimitScope = 'rsvp' | 'wish' | 'login' | 'signup';

export interface RateLimitOptions {
  /** Kunci unik, mis. `rsvp:ip:1.2.3.4` */
  key: string;
  limit: number;
  windowSec: number;
}

/**
 * Jalankan rate limit: Upstash bila dikonfigurasi, jika tidak (atau gagal)
 * jatuh ke penyimpanan memori per-proses.
 */
export async function rateLimit({
  key,
  limit,
  windowSec,
}: RateLimitOptions): Promise<RateLimitResult> {
  const remote = await upstashRateLimit(key, limit, windowSec);
  if (remote) return remote;
  return memoryRateLimit(key, limit, windowSec * 1000);
}

function envNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** Batas bawaan (bisa diubah lewat env, dipakai E2E untuk mempercepat uji spam). */
export function rateLimitConfig(scope: RateLimitScope): { limit: number; windowSec: number } {
  if (scope === 'rsvp') {
    return {
      limit: envNumber('RATE_LIMIT_RSVP', 12),
      windowSec: envNumber('RATE_LIMIT_WINDOW', 600),
    };
  }
  if (scope === 'login') {
    // Perlambat brute-force kata sandi per IP (docs/10 §D).
    return {
      limit: envNumber('RATE_LIMIT_LOGIN', 10),
      windowSec: envNumber('RATE_LIMIT_LOGIN_WINDOW', 600),
    };
  }
  if (scope === 'signup') {
    // Onboarding publik tanpa kata sandi (Fase 25B): pintu masuk baru, jadi
    // lebih ketat daripada RSVP.
    return {
      limit: envNumber('RATE_LIMIT_SIGNUP', 6),
      windowSec: envNumber('RATE_LIMIT_SIGNUP_WINDOW', 600),
    };
  }
  return {
    limit: envNumber('RATE_LIMIT_WISH', 8),
    windowSec: envNumber('RATE_LIMIT_WINDOW', 600),
  };
}

/** Gabungkan dua penjaga (per-IP dan per-kode tamu); yang paling ketat menang. */
export async function rateLimitPair(params: {
  scope: RateLimitScope;
  ip: string;
  code?: string | null;
}): Promise<{ success: boolean; resetAt: number }> {
  const { limit, windowSec } = rateLimitConfig(params.scope);
  const checks = [rateLimit({ key: `${params.scope}:ip:${params.ip}`, limit, windowSec })];

  if (params.code) {
    const codeLimit = envNumber(
      params.scope === 'rsvp'
        ? 'RATE_LIMIT_RSVP_CODE'
        : params.scope === 'signup'
          ? 'RATE_LIMIT_SIGNUP_EMAIL'
          : 'RATE_LIMIT_WISH_CODE',
      Math.max(2, Math.ceil(limit / 2)),
    );
    checks.push(
      rateLimit({
        key: `${params.scope}:code:${params.code}`,
        limit: codeLimit,
        windowSec,
      }),
    );
  }

  const results = await Promise.all(checks);
  const blocked = results.find((result) => !result.success);
  return {
    success: !blocked,
    resetAt: blocked?.resetAt ?? results[0]?.resetAt ?? Date.now(),
  };
}

/** IP klien dari header proxy Vercel/Cloudflare; fallback `unknown`. */
export async function getClientIp(): Promise<string> {
  const headerStore = await headers();
  const forwarded = headerStore.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return headerStore.get('x-real-ip') ?? 'unknown';
}

/** Honeypot: field tersembunyi harus tetap kosong (bot mengisinya). */
export function isHoneypotFilled(formData: FormData, field = 'company'): boolean {
  const value = formData.get(field);
  return typeof value === 'string' && value.trim().length > 0;
}

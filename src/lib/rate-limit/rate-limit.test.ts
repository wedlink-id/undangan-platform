import { afterEach, describe, expect, it } from 'vitest';
import { isHoneypotFilled, rateLimitConfig, rateLimitPair } from '@/lib/rate-limit';
import { memoryRateLimit, resetMemoryRateLimit } from '@/lib/rate-limit/memory';

const ENV_KEYS = [
  'RATE_LIMIT_RSVP',
  'RATE_LIMIT_WISH',
  'RATE_LIMIT_WINDOW',
  'RATE_LIMIT_RSVP_CODE',
  'RATE_LIMIT_WISH_CODE',
  'RATE_LIMIT_LOGIN',
  'RATE_LIMIT_LOGIN_WINDOW',
];

afterEach(() => {
  resetMemoryRateLimit();
  for (const key of ENV_KEYS) delete process.env[key];
});

describe('memoryRateLimit (fallback tanpa Upstash)', () => {
  it('mengizinkan sampai batas lalu menolak', () => {
    const start = 1_700_000_000_000;
    expect(memoryRateLimit('ip:1', 3, 60_000, start).success).toBe(true);
    expect(memoryRateLimit('ip:1', 3, 60_000, start).success).toBe(true);
    expect(memoryRateLimit('ip:1', 3, 60_000, start).success).toBe(true);
    const blocked = memoryRateLimit('ip:1', 3, 60_000, start);
    expect(blocked.success).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it('mereset hitungan setelah jendela waktu lewat', () => {
    const start = 1_700_000_000_000;
    memoryRateLimit('ip:2', 1, 1_000, start);
    expect(memoryRateLimit('ip:2', 1, 1_000, start + 500).success).toBe(false);
    expect(memoryRateLimit('ip:2', 1, 1_000, start + 1_500).success).toBe(true);
  });

  it('memisahkan kunci berbeda', () => {
    memoryRateLimit('a', 1, 1_000);
    expect(memoryRateLimit('b', 1, 1_000).success).toBe(true);
  });
});

describe('rateLimitPair', () => {
  it('memblokir setelah batas per-kode tamu tercapai', async () => {
    process.env.RATE_LIMIT_RSVP = '50';
    process.env.RATE_LIMIT_RSVP_CODE = '2';

    expect((await rateLimitPair({ scope: 'rsvp', ip: '1.1.1.1', code: 'budi-x5' })).success).toBe(
      true,
    );
    expect((await rateLimitPair({ scope: 'rsvp', ip: '1.1.1.1', code: 'budi-x5' })).success).toBe(
      true,
    );
    const third = await rateLimitPair({ scope: 'rsvp', ip: '1.1.1.1', code: 'budi-x5' });
    expect(third.success).toBe(false);
    expect(third.resetAt).toBeGreaterThan(Date.now());
  });

  it('kode tamu lain tetap boleh saat kode pertama diblokir', async () => {
    process.env.RATE_LIMIT_RSVP = '50';
    process.env.RATE_LIMIT_RSVP_CODE = '1';
    await rateLimitPair({ scope: 'rsvp', ip: '2.2.2.2', code: 'kode-a' });
    expect((await rateLimitPair({ scope: 'rsvp', ip: '2.2.2.2', code: 'kode-a' })).success).toBe(
      false,
    );
    expect((await rateLimitPair({ scope: 'rsvp', ip: '2.2.2.2', code: 'kode-b' })).success).toBe(
      true,
    );
  });

  it('memblokir berdasarkan IP meski kode berbeda', async () => {
    process.env.RATE_LIMIT_WISH = '2';
    await rateLimitPair({ scope: 'wish', ip: '3.3.3.3', code: 'a' });
    await rateLimitPair({ scope: 'wish', ip: '3.3.3.3', code: 'b' });
    expect((await rateLimitPair({ scope: 'wish', ip: '3.3.3.3', code: 'c' })).success).toBe(false);
  });

  it('konfigurasi terbaca dari env dengan nilai aman', () => {
    process.env.RATE_LIMIT_RSVP = '7';
    process.env.RATE_LIMIT_WINDOW = '120';
    expect(rateLimitConfig('rsvp')).toEqual({ limit: 7, windowSec: 120 });
    delete process.env.RATE_LIMIT_RSVP;
    expect(rateLimitConfig('rsvp').limit).toBe(12);
  });

  it('batas login punya default aman dan bisa diatur env', () => {
    expect(rateLimitConfig('login')).toEqual({ limit: 10, windowSec: 600 });
    process.env.RATE_LIMIT_LOGIN = '3';
    process.env.RATE_LIMIT_LOGIN_WINDOW = '60';
    expect(rateLimitConfig('login')).toEqual({ limit: 3, windowSec: 60 });
  });
});

describe('honeypot', () => {
  it('mendeteksi field jebakan yang diisi bot', () => {
    const empty = new FormData();
    empty.set('company', '   ');
    expect(isHoneypotFilled(empty)).toBe(false);

    const filled = new FormData();
    filled.set('company', 'https://spam.example');
    expect(isHoneypotFilled(filled)).toBe(true);
  });
});

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  isTurnstileEnabled,
  parseTurnstileResponse,
  turnstileSiteKey,
  verifyTurnstile,
} from '@/lib/captcha/turnstile';

const ENV_KEYS = ['NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY'] as const;
const saved: Record<string, string | undefined> = {};

beforeEach(() => {
  for (const key of ENV_KEYS) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

describe('konfigurasi Turnstile', () => {
  it('nonaktif tanpa kunci sama sekali', () => {
    expect(isTurnstileEnabled()).toBe(false);
    expect(turnstileSiteKey()).toBeNull();
  });

  it('nonaktif bila hanya site key yang diisi (klien saja tidak cukup)', () => {
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'site-key';
    expect(isTurnstileEnabled()).toBe(false);
  });

  it('nonaktif bila hanya secret key yang diisi', () => {
    process.env.TURNSTILE_SECRET_KEY = 'secret';
    expect(isTurnstileEnabled()).toBe(false);
  });

  it('aktif hanya bila keduanya terisi', () => {
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'site-key';
    process.env.TURNSTILE_SECRET_KEY = 'secret';
    expect(isTurnstileEnabled()).toBe(true);
    expect(turnstileSiteKey()).toBe('site-key');
  });
});

describe('parseTurnstileResponse', () => {
  it('sukses', () => {
    expect(parseTurnstileResponse({ success: true })).toEqual({ ok: true });
  });

  it('mengambil kode galat pertama', () => {
    expect(
      parseTurnstileResponse({ success: false, 'error-codes': ['invalid-input-response'] }),
    ).toEqual({ ok: false, reason: 'invalid-input-response' });
  });

  it('respons rusak tetap gagal (fail-closed)', () => {
    expect(parseTurnstileResponse(null).ok).toBe(false);
    expect(parseTurnstileResponse('ok').ok).toBe(false);
    expect(parseTurnstileResponse({ success: 'true' }).ok).toBe(false);
  });
});

describe('verifyTurnstile', () => {
  it('lolos otomatis bila captcha tidak dikonfigurasi', async () => {
    await expect(verifyTurnstile(null)).resolves.toEqual({ ok: true });
  });

  it('menolak token kosong saat captcha aktif', async () => {
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'site-key';
    process.env.TURNSTILE_SECRET_KEY = 'secret';
    await expect(verifyTurnstile('')).resolves.toEqual({ ok: false, reason: 'token-kosong' });
  });
});

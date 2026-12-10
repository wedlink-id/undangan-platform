import { beforeEach, describe, expect, it } from 'vitest';
import {
  MAGIC_LINK_TTL_MS,
  consumeMagicLink,
  createMagicLink,
  magicLinkCount,
  magicLinkUrl,
  resetMagicLinks,
} from '@/lib/auth/magic-link';

const USER = { userId: 'user-1', email: 'Laras@Example.com' };

beforeEach(() => resetMagicLinks());

describe('createMagicLink', () => {
  it('membuat token acak yang tidak bisa ditebak', () => {
    const first = createMagicLink(USER);
    const second = createMagicLink(USER);
    expect(first.token).toHaveLength(64);
    expect(first.token).not.toBe(second.token);
  });

  it('menormalkan email', () => {
    expect(createMagicLink(USER).email).toBe('laras@example.com');
  });

  it('berumur pendek sesuai konstanta', () => {
    const record = createMagicLink({ ...USER, now: 1_000 });
    expect(record.expiresAt).toBe(1_000 + MAGIC_LINK_TTL_MS);
  });
});

describe('consumeMagicLink', () => {
  it('berhasil sekali dan menandai terpakai', () => {
    const { token } = createMagicLink(USER);
    expect(consumeMagicLink(token)).toMatchObject({ ok: true, userId: 'user-1' });
    expect(consumeMagicLink(token)).toEqual({ ok: false, reason: 'sudah-dipakai' });
  });

  it('menolak token kedaluwarsa tanpa menghapusnya', () => {
    const { token } = createMagicLink({ ...USER, now: 0, ttlMs: 10 });
    expect(consumeMagicLink(token, 11)).toEqual({ ok: false, reason: 'kedaluwarsa' });
    expect(magicLinkCount()).toBe(1);
  });

  it('token asing tidak ditemukan', () => {
    expect(consumeMagicLink('tidak-ada')).toEqual({ ok: false, reason: 'tidak-ditemukan' });
  });

  it('token kedaluwarsa tidak bisa dipakai setelah waktunya lewat', () => {
    const { token } = createMagicLink({ ...USER, now: 0, ttlMs: 5 });
    expect(consumeMagicLink(token, 6)).toMatchObject({ ok: false });
    expect(consumeMagicLink(token, 4)).toMatchObject({ ok: true });
  });
});

describe('magicLinkUrl', () => {
  it('membentuk URL masuk dari NEXT_PUBLIC_APP_URL', () => {
    const previous = process.env.NEXT_PUBLIC_APP_URL;
    process.env.NEXT_PUBLIC_APP_URL = 'https://undangan.test/';
    expect(magicLinkUrl('abc')).toBe('https://undangan.test/masuk/abc');
    process.env.NEXT_PUBLIC_APP_URL = previous;
  });
});

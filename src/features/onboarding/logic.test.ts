import { describe, expect, it } from 'vitest';
import {
  DRAFT_TTL_DAYS,
  draftSlug,
  firstFreeSlug,
  isStaleDraft,
  splitCoupleName,
} from '@/features/onboarding/logic';

describe('splitCoupleName', () => {
  it('memisah dengan & dan kata "dan"', () => {
    expect(splitCoupleName('Laras & Bima')).toEqual({ brideName: 'Laras', groomName: 'Bima' });
    expect(splitCoupleName('Laras dan Bima')).toEqual({ brideName: 'Laras', groomName: 'Bima' });
  });

  it('merapikan spasi berlebih', () => {
    expect(splitCoupleName('  Laras   &   Bima  ')).toEqual({
      brideName: 'Laras',
      groomName: 'Bima',
    });
  });

  it('tanpa pemisah: nama pertama diisi, pasangan dibiarkan kosong', () => {
    expect(splitCoupleName('Laras')).toEqual({ brideName: 'Laras', groomName: '' });
  });

  it('nama dengan lebih dari dua bagian digabung kembali', () => {
    expect(splitCoupleName('Laras Ayu & Bima Sakti')).toEqual({
      brideName: 'Laras Ayu',
      groomName: 'Bima Sakti',
    });
  });
});

describe('draftSlug', () => {
  it('membuat slug huruf kecil tanpa spasi', () => {
    expect(draftSlug('Laras & Bima')).toBe('laras-bima');
  });

  it('membuang aksen dan tanda baca', () => {
    expect(draftSlug('Citra & Déa!')).toBe('citra-dea');
  });

  it('tidak berakhir dengan tanda hubung', () => {
    expect(draftSlug('Laras &')).toBe('laras');
  });

  it('membatasi panjang slug', () => {
    expect(draftSlug('a'.repeat(80)).length).toBeLessThanOrEqual(40);
  });
});

describe('firstFreeSlug', () => {
  it('memakai slug dasar bila belum dipakai', () => {
    expect(firstFreeSlug('laras-bima', () => false)).toBe('laras-bima');
  });

  it('menambah angka saat bentrok', () => {
    const taken = new Set(['laras-bima', 'laras-bima-2']);
    expect(firstFreeSlug('laras-bima', (slug) => taken.has(slug))).toBe('laras-bima-3');
  });

  it('memakai "undangan" bila dasar kosong', () => {
    expect(firstFreeSlug('', () => false)).toBe('undangan');
  });

  it('menyerah dengan null bila semua percobaan dipakai', () => {
    expect(firstFreeSlug('x', () => true, 3)).toBeNull();
  });
});

describe('isStaleDraft', () => {
  const now = new Date('2026-06-10T00:00:00.000Z');

  it('draf hari ini belum kedaluwarsa', () => {
    expect(isStaleDraft('2026-06-09T12:00:00.000Z', now)).toBe(false);
  });

  it('draf lebih tua dari batas dianggap sampah', () => {
    const old = new Date(now.getTime() - (DRAFT_TTL_DAYS + 1) * 86_400_000).toISOString();
    expect(isStaleDraft(old, now)).toBe(true);
  });

  it('tanggal rusak tidak dianggap sampah (lebih aman tidak menghapus)', () => {
    expect(isStaleDraft('bukan-tanggal', now)).toBe(false);
  });
});

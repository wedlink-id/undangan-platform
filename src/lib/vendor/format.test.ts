import { describe, expect, it } from 'vitest';
import { instagramHref, modalPrice, vendorLevel, waHref } from '@/lib/vendor/format';
import { FALLBACK_LEVELS } from '@/lib/vendor/config';

describe('vendorLevel', () => {
  it('memberi level terendah untuk vendor baru', () => {
    expect(vendorLevel(0).label).toBe('Bronze');
  });

  it('menaikkan level mengikuti jumlah undangan aktif', () => {
    expect(vendorLevel(16).label).toBe('Silver');
    expect(vendorLevel(50).label).toBe('Gold');
    expect(vendorLevel(100).label).toBe('Platinum');
  });

  it('level yang dikembalikan selalu ada di konfigurasi', () => {
    const level = vendorLevel(999);
    expect(FALLBACK_LEVELS.some((item) => item.label === level.label)).toBe(true);
  });

  it('mengikuti konfigurasi yang diberikan (bukan angka hardcode)', () => {
    const custom = [{ level: 'mitra', label: 'Mitra', minActive: 0, discountPct: 12 }];
    expect(vendorLevel(999, custom).label).toBe('Mitra');
    expect(vendorLevel(999, custom).discountPct).toBe(12);
  });
});

describe('modalPrice', () => {
  it('memotong harga paket sesuai diskon level', () => {
    expect(modalPrice(100_000, 10)).toBe(90_000);
    expect(modalPrice(110_000, 2)).toBe(107_800);
  });

  it('tanpa diskon mengembalikan harga penuh', () => {
    expect(modalPrice(280_000, 0)).toBe(280_000);
  });
});

describe('waHref', () => {
  it('menormalkan nomor menjadi tautan wa.me', () => {
    expect(waHref('+62 812-3456-7890')).toBe('https://wa.me/6281234567890');
  });

  it('menyertakan pesan bila diberikan', () => {
    expect(waHref('6281234567890', 'Halo vendor')).toBe(
      'https://wa.me/6281234567890?text=Halo%20vendor',
    );
  });

  it('mengembalikan null untuk nomor kosong atau terlalu pendek', () => {
    expect(waHref(null)).toBeNull();
    expect(waHref('123')).toBeNull();
  });
});

describe('instagramHref', () => {
  it('menerima URL penuh', () => {
    expect(instagramHref('https://instagram.com/nusantara')).toBe(
      'https://instagram.com/nusantara',
    );
  });

  it('mengubah handle menjadi URL', () => {
    expect(instagramHref('@nusantara.wedding')).toBe('https://instagram.com/nusantara.wedding');
  });

  it('mengembalikan null bila kosong', () => {
    expect(instagramHref(null)).toBeNull();
  });
});

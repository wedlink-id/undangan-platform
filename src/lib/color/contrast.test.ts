import { describe, expect, it } from 'vitest';
import { checkPalette, contrastLevel, contrastRatio, parseHex } from '@/lib/color/contrast';

describe('kontras WCAG', () => {
  it('hitam di atas putih = 21:1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBe(21);
  });

  it('warna sama = 1:1', () => {
    expect(contrastRatio('#e11d48', '#e11d48')).toBe(1);
  });

  it('mendukung hex 3 digit dan huruf besar', () => {
    expect(parseHex('#FFF')).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHex('#AABBCC')).toEqual({ r: 170, g: 187, b: 204 });
  });

  it('menolak warna tidak valid', () => {
    expect(parseHex('merah')).toBeNull();
    expect(parseHex('#12')).toBeNull();
    expect(contrastRatio('red', '#ffffff')).toBeNull();
    expect(contrastLevel(null)).toBe('fail');
  });

  it('membedakan lulus AA, hanya teks besar, dan gagal', () => {
    expect(contrastLevel(contrastRatio('#1c1917', '#fafaf9'))).toBe('pass');
    expect(contrastLevel(contrastRatio('#949494', '#ffffff'))).toBe('large');
    expect(contrastLevel(contrastRatio('#c8c8c8', '#ffffff'))).toBe('fail');
  });

  it('laporan palet menandai pasangan berisiko', () => {
    const checks = checkPalette({
      text: '#1c1917',
      bg: '#fafaf9',
      primary: '#f5f5f4',
      muted: '#78716c',
      surface: '#ffffff',
    });
    expect(checks).toHaveLength(5);
    const primary = checks.find((check) => check.pair.includes('Aksen utama'));
    expect(primary?.level).toBe('fail');
    expect(checks[0]?.level).toBe('pass');
  });
});

import { describe, expect, it } from 'vitest';
import type { ThemeColorway } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';
import { applyColorway, colorwaySwatches } from '@/themes/_core/tokens';
import { THEME_MANIFESTS } from '@/themes/_core/registry';

const base = THEME_MANIFESTS['minimal-mono']?.defaultTokens;
if (!base) throw new Error('manifest minimal-mono tidak ditemukan');

const colorways: ThemeColorway[] = [
  {
    id: 'satu',
    name: 'Satu',
    swatches: ['#111111', '#eeeeee'],
    tokens: { ...base, colors: { ...base.colors, primary: '#111111' } },
  },
  {
    id: 'dua',
    name: 'Dua',
    swatches: [],
    tokens: {
      ...base,
      colors: { ...base.colors, primary: '#224422', bg: '#f0f5f0' },
      fonts: { ...base.fonts, script: FONT_STACKS.greatVibes },
      motion: { ...base.motion, intensity: 'high' },
    },
  },
];

describe('applyColorway', () => {
  it('tanpa colorway mengembalikan token dasar apa adanya', () => {
    expect(applyColorway(base, undefined, undefined)).toBe(base);
    expect(applyColorway(base, [], 'dua')).toBe(base);
  });

  it('memakai varian pertama bila colorwayId kosong', () => {
    expect(applyColorway(base, colorways, undefined).colors.primary).toBe('#111111');
  });

  it('menerapkan varian yang dipilih (warna, font, motion)', () => {
    const resolved = applyColorway(base, colorways, 'dua');
    expect(resolved.colors.primary).toBe('#224422');
    expect(resolved.colors.bg).toBe('#f0f5f0');
    expect(resolved.fonts.script).toBe(FONT_STACKS.greatVibes);
    expect(resolved.motion.intensity).toBe('high');
    // Properti yang tidak diubah varian tetap dari token dasar.
    expect(resolved.radius).toBe(base.radius);
  });

  it('colorwayId asing jatuh ke varian pertama (data lama aman)', () => {
    expect(applyColorway(base, colorways, 'tidak-ada').colors.primary).toBe('#111111');
  });

  it('swatches kosong memakai warna token varian', () => {
    expect(colorwaySwatches(colorways[1] as ThemeColorway)).toEqual(['#224422', '#f0f5f0']);
  });
});

describe('manifest keluarga terdaftar', () => {
  it('setiap tema punya family, varian warna, dan preset hero', () => {
    for (const manifest of Object.values(THEME_MANIFESTS)) {
      expect(manifest.family.length).toBeGreaterThan(0);
      expect(manifest.colorways?.length ?? 0).toBeGreaterThan(0);
      expect(manifest.layouts?.hero?.length ?? 0).toBeGreaterThan(0);
    }
  });

  it('id varian unik dalam satu manifest', () => {
    for (const manifest of Object.values(THEME_MANIFESTS)) {
      const ids = (manifest.colorways ?? []).map((colorway) => colorway.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

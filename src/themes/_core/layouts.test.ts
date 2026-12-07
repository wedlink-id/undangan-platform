import { describe, expect, it } from 'vitest';
import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';
import {
  defaultLayout,
  layoutFor,
  presetsFor,
  resolveSectionLayouts,
  sanitizeLayouts,
} from '@/themes/_core/layouts';

const tokens: ThemeTokens = {
  colors: {
    bg: '#fff',
    surface: '#fff',
    primary: '#111',
    accent: '#888',
    text: '#111',
    muted: '#555',
  },
  fonts: { display: FONT_STACKS.playfair, body: FONT_STACKS.inter },
  radius: '8px',
  motion: { intensity: 'low', ease: 'ease' },
};

const manifest: ThemeManifest = {
  slug: 'uji',
  name: 'Uji',
  description: '',
  category: ['modern'],
  tier: 'basic',
  palette: [],
  supports: ['cover', 'hero', 'gallery'],
  defaultTokens: tokens,
  previewImage: '',
  opening: 'fade',
  family: 'uji',
  layouts: {
    hero: ['hero-framed', 'hero-full'],
    gallery: ['gallery-carousel', 'gallery-grid'],
  },
};

describe('presetsFor', () => {
  it('mengambil label dari katalog dan menjaga urutan manifest', () => {
    expect(presetsFor(manifest, 'hero').map((preset) => preset.id)).toEqual([
      'hero-framed',
      'hero-full',
    ]);
    expect(presetsFor(manifest, 'hero')[0]?.label).toBe('Terbingkai arch');
  });

  it('mengembalikan kosong untuk section tanpa preset', () => {
    expect(presetsFor(manifest, 'couple')).toEqual([]);
  });

  it('memberi label otomatis untuk id preset di luar katalog', () => {
    const custom = { ...manifest, layouts: { hero: ['hero-kilo'] } };
    expect(presetsFor(custom, 'hero')[0]?.label).toBe('Hero Kilo');
  });
});

describe('sanitizeLayouts', () => {
  it('membuang section/preset yang tidak didukung manifest', () => {
    expect(
      sanitizeLayouts(manifest, {
        hero: 'hero-full',
        gallery: 'gallery-masonry',
        couple: 'couple-side',
        bogus: 'x',
      }),
    ).toEqual({ hero: 'hero-full' });
  });

  it('aman untuk data lama (null/undefined/string)', () => {
    expect(sanitizeLayouts(manifest, null)).toEqual({});
    expect(sanitizeLayouts(manifest, undefined)).toEqual({});
    expect(sanitizeLayouts(manifest, 'hero-full')).toEqual({});
    expect(sanitizeLayouts(manifest, { hero: 42 })).toEqual({});
  });
});

describe('resolveSectionLayouts', () => {
  it('memakai default manifest saat pemilik belum memilih', () => {
    expect(resolveSectionLayouts(manifest, undefined)).toEqual({
      hero: 'hero-framed',
      gallery: 'gallery-carousel',
    });
  });

  it('menghormati pilihan pemilik yang valid dan mengabaikan yang asing', () => {
    expect(
      resolveSectionLayouts(manifest, { hero: 'hero-full', gallery: 'gallery-masonry' }),
    ).toEqual({ hero: 'hero-full', gallery: 'gallery-carousel' });
  });

  it('defaultLayout adalah preset pertama', () => {
    expect(defaultLayout(manifest, 'hero')).toBe('hero-framed');
    expect(defaultLayout(manifest, 'couple')).toBeUndefined();
  });

  it('layoutFor mengembalikan preset aktif satu section', () => {
    expect(layoutFor(manifest, { gallery: 'gallery-grid' }, 'gallery')).toBe('gallery-grid');
  });
});

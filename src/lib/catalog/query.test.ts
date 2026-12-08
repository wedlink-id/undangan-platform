import { describe, expect, it } from 'vitest';
import {
  EMPTY_FILTERS,
  chipCounts,
  emptyStateSuggestions,
  filterThemes,
  isFilterActive,
  parseCatalogSearch,
  themeMatchesQuery,
  toCatalogSearch,
} from '@/lib/catalog/query';
import type { CatalogTheme } from '@/lib/catalog/types';

function theme(patch: Partial<CatalogTheme> = {}): CatalogTheme {
  return {
    slug: 'tema-a',
    name: 'Tema A',
    description: 'Deskripsi contoh',
    category: ['minimalis'],
    tier: 'premium',
    badges: [],
    palette: ['#111111'],
    tags: ['bersih'],
    flexible: true,
    releasedAt: '2026-03-01T00:00:00.000Z',
    usageCount30d: 0,
    sortOrder: 1,
    previewImage: '/themes/tema-a/mockups/a.webp',
    variants: [
      { id: 'a', name: 'A', swatches: ['#111111'], image: '/a.webp', heroImage: '/hero.webp' },
    ],
    opening: 'fade',
    supports: ['cover'],
    ...patch,
  };
}

const THEMES: CatalogTheme[] = [
  theme({
    slug: 'mono',
    name: 'Minimal Mono',
    category: ['minimalis'],
    tags: ['minimalis', 'modern'],
    palette: ['#111111'],
  }),
  theme({
    slug: 'jawa',
    name: 'Javanese Batik',
    category: ['adat'],
    tags: ['adat', 'jawa', 'batik'],
    tier: 'eksklusif',
    palette: ['#5a3a22', '#c9a24b'],
    variants: [
      {
        id: 'soga',
        name: 'Soga',
        swatches: ['#5a3a22'],
        image: '/j.webp',
        heroImage: '/j-hero.webp',
      },
    ],
    flexible: false,
  }),
  theme({
    slug: 'rose',
    name: 'Rose Garden',
    category: ['floral'],
    tags: ['floral', 'mawar'],
    tier: 'premium',
  }),
  theme({
    slug: 'moody',
    name: 'Dark Moody',
    category: ['luxury'],
    tags: ['gelap', 'sinematik'],
    tier: 'premium',
  }),
  theme({
    slug: 'royal',
    name: 'Royal Gold',
    category: ['luxury'],
    tags: ['emas'],
    tier: 'luxury',
  }),
];

describe('parseCatalogSearch', () => {
  it('mengosongkan filter tanpa query', () => {
    expect(parseCatalogSearch({})).toEqual(EMPTY_FILTERS);
  });

  it('membaca gaya/paket multi-pilih dan q', () => {
    const parsed = parseCatalogSearch({
      gaya: 'adat,islami',
      paket: 'premium,eksklusif',
      q: 'jawa',
    });
    expect(parsed.gaya).toEqual(['adat', 'islami']);
    expect(parsed.paket).toEqual(['premium', 'eksklusif']);
    expect(parsed.q).toBe('jawa');
  });

  it('membuang nilai asing dan tab tak dikenal', () => {
    const parsed = parseCatalogSearch({ gaya: 'adat,ngawur', paket: 'gratis', tab: 'lain' });
    expect(parsed.gaya).toEqual(['adat']);
    expect(parsed.paket).toEqual([]);
    expect(parsed.tab).toBe('pernikahan');
  });

  it('menerima URLSearchParams (dipakai tombol back)', () => {
    const parsed = parseCatalogSearch(new URLSearchParams('?tab=acara-lain&gaya=floral&q=mawar'));
    expect(parsed).toMatchObject({ tab: 'acara-lain', gaya: ['floral'], q: 'mawar' });
  });

  it('membatasi panjang q', () => {
    expect(parseCatalogSearch({ q: 'a'.repeat(200) }).q).toHaveLength(60);
  });
});

describe('toCatalogSearch', () => {
  it('tidak menulis parameter kosong', () => {
    expect(toCatalogSearch(EMPTY_FILTERS)).toBe('');
  });

  it('menstabilkan urutan agar URL bisa dibagikan', () => {
    expect(
      toCatalogSearch({
        tab: 'pernikahan',
        gaya: ['islami', 'adat'],
        paket: ['premium'],
        q: 'jawa',
      }),
    ).toBe('?gaya=adat,islami&paket=premium&q=jawa');
  });

  it('round-trip parse → string → parse', () => {
    const filters = { tab: 'acara-lain' as const, gaya: ['dark'], paket: ['luxury'], q: 'emas' };
    expect(parseCatalogSearch(new URLSearchParams(toCatalogSearch(filters)))).toEqual(filters);
  });
});

describe('filterThemes', () => {
  it('tanpa filter mengembalikan semua', () => {
    expect(filterThemes(THEMES, EMPTY_FILTERS)).toHaveLength(THEMES.length);
  });

  it('gaya multi-pilih berlaku OR', () => {
    const result = filterThemes(THEMES, { ...EMPTY_FILTERS, gaya: ['adat', 'floral'] });
    expect(result.map((item) => item.slug)).toEqual(['jawa', 'rose']);
  });

  it('paket berlaku OR dan digabung AND dengan gaya', () => {
    const result = filterThemes(THEMES, { ...EMPTY_FILTERS, gaya: ['adat'], paket: ['eksklusif'] });
    expect(result.map((item) => item.slug)).toEqual(['jawa']);
  });

  it('chip "Desain fleksibel" memakai flag manifest', () => {
    expect(filterThemes(THEMES, { ...EMPTY_FILTERS, gaya: ['fleksibel'] })).not.toContainEqual(
      expect.objectContaining({ slug: 'jawa' }),
    );
  });

  it('chip "Dark & moody" memakai tag gelap', () => {
    expect(
      filterThemes(THEMES, { ...EMPTY_FILTERS, gaya: ['dark'] }).map((item) => item.slug),
    ).toEqual(['moody']);
  });

  it('pencarian menjangkau nama, tag, warna, dan deskripsi', () => {
    expect(filterThemes(THEMES, { ...EMPTY_FILTERS, q: 'jawa' }).map((item) => item.slug)).toEqual([
      'jawa',
    ]);
    expect(
      filterThemes(THEMES, { ...EMPTY_FILTERS, q: 'c9a24b' }).map((item) => item.slug),
    ).toEqual(['jawa']);
    expect(themeMatchesQuery(THEMES[0] as CatalogTheme, 'deskripsi contoh')).toBe(true);
  });

  it('kata kunci ganda harus cocok semua', () => {
    expect(filterThemes(THEMES, { ...EMPTY_FILTERS, q: 'jawa batik' })).toHaveLength(1);
    expect(filterThemes(THEMES, { ...EMPTY_FILTERS, q: 'jawa floral' })).toHaveLength(0);
  });
});

describe('isFilterActive & saran hasil kosong', () => {
  it('mengenali filter aktif', () => {
    expect(isFilterActive(EMPTY_FILTERS)).toBe(false);
    expect(isFilterActive({ ...EMPTY_FILTERS, q: 'x' })).toBe(true);
  });

  it('menyarankan chip lain dan tombol hapus filter', () => {
    const suggestions = emptyStateSuggestions(
      { ...EMPTY_FILTERS, gaya: ['game'], q: 'tidak ada' },
      THEMES,
    );
    expect(suggestions.clearAll).toBe(true);
    expect(suggestions.chips.length).toBeGreaterThan(0);
    expect(suggestions.chips.map((chip) => chip.id)).not.toContain('game');
  });

  it('menghitung jumlah tema per chip dari data nyata', () => {
    const counts = chipCounts(THEMES);
    expect(counts.semua).toBe(THEMES.length);
    expect(counts.adat).toBe(1);
    expect(counts.luxury).toBeGreaterThanOrEqual(1);
  });
});

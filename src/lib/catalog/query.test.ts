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

  it('membaca filter favorit dari URL', () => {
    expect(parseCatalogSearch({ favorit: '1' }).favorit).toBe(true);
    expect(parseCatalogSearch({ favorit: '0' }).favorit).toBe(false);
    expect(parseCatalogSearch({}).favorit).toBe(false);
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
        warna: [],
        paket: ['premium'],
        q: 'jawa',
      }),
    ).toBe('?gaya=adat,islami&paket=premium&q=jawa');
  });

  it('round-trip parse → string → parse', () => {
    const filters = {
      tab: 'acara-lain' as const,
      gaya: ['dark'],
      warna: ['kuning'],
      paket: ['luxury'],
      q: 'emas',
      favorit: false,
    };
    expect(parseCatalogSearch(new URLSearchParams(toCatalogSearch(filters)))).toEqual(filters);
  });

  it('menulis favorit=1 hanya saat aktif', () => {
    expect(toCatalogSearch({ ...EMPTY_FILTERS, favorit: true })).toBe('?favorit=1');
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

describe('filter warna (?warna=)', () => {
  it('membaca dan menormalkan keluarga warna dari URL', () => {
    expect(parseCatalogSearch({ warna: 'merah' }).warna).toEqual(['merah']);
    expect(parseCatalogSearch({ warna: 'MERAH, biru' }).warna).toEqual(['merah', 'biru']);
  });

  it('membuang warna di luar daftar chip', () => {
    expect(parseCatalogSearch({ warna: 'merah,tidak-ada' }).warna).toEqual(['merah']);
  });

  it('ditulis balik ke URL secara stabil', () => {
    expect(toCatalogSearch({ ...EMPTY_FILTERS, warna: ['ungu', 'merah'] })).toBe(
      '?warna=merah,ungu',
    );
  });

  it('membuat filter dianggap aktif', () => {
    expect(isFilterActive({ ...EMPTY_FILTERS, warna: ['hijau'] })).toBe(true);
  });

  it('menyaring tema berdasarkan palet', () => {
    const maroon = theme({ slug: 'maroon', palette: ['#8c2f39'] });
    const navy = theme({ slug: 'navy', palette: ['#1e3a5f'] });
    const result = filterThemes([maroon, navy], { ...EMPTY_FILTERS, warna: ['merah'] });
    expect(result.map((item) => item.slug)).toEqual(['maroon']);
  });

  it('swatch varian ikut menentukan keluarga warna', () => {
    const dark = theme({
      slug: 'gelap',
      palette: ['#0b0b0b'],
      variants: [
        { id: 'a', name: 'A', swatches: ['#0b0b0b'], image: '/a.webp', heroImage: '/h.webp' },
        { id: 'b', name: 'B', swatches: ['#3f6212'], image: '/b.webp', heroImage: '/h2.webp' },
      ],
    });
    const result = filterThemes([dark], { ...EMPTY_FILTERS, warna: ['hijau'] });
    expect(result.map((item) => item.slug)).toEqual(['gelap']);
  });

  it('beberapa warna berlaku OR di dalam kelompoknya', () => {
    const maroon = theme({ slug: 'maroon', palette: ['#8c2f39'] });
    const navy = theme({ slug: 'navy', palette: ['#1e3a5f'] });
    const single = filterThemes([maroon, navy], { ...EMPTY_FILTERS, warna: ['merah'] });
    const multi = filterThemes([maroon, navy], { ...EMPTY_FILTERS, warna: ['merah', 'biru'] });
    expect(single).toHaveLength(1);
    expect(multi).toHaveLength(2);
  });

  it('warna digabung dengan gaya memakai AND antar kelompok', () => {
    const floralMaroon = theme({
      slug: 'floral-maroon',
      category: ['floral'],
      palette: ['#8c2f39'],
    });
    const adatMaroon = theme({ slug: 'adat-maroon', category: ['adat'], palette: ['#8c2f39'] });
    const result = filterThemes([floralMaroon, adatMaroon], {
      ...EMPTY_FILTERS,
      gaya: ['floral'],
      warna: ['merah'],
    });
    expect(result.map((item) => item.slug)).toEqual(['floral-maroon']);
  });

  it('menghitung jumlah tema per chip warna', () => {
    const maroon = theme({
      slug: 'maroon',
      palette: ['#8c2f39'],
      variants: [
        { id: 'a', name: 'A', swatches: ['#8c2f39'], image: '/a.webp', heroImage: '/h.webp' },
      ],
    });
    const mono = theme({ slug: 'mono', palette: ['#111111'] });
    const counts = chipCounts([maroon, mono]);
    expect(counts.merah).toBe(1);
    expect(counts.netral).toBe(1);
  });
});

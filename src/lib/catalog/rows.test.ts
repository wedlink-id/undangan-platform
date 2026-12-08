import { describe, expect, it } from 'vitest';
import { buildCatalogRows, newReleaseThemes, topThemes } from '@/lib/catalog/rows';
import { buildCatalogThemes, SOCIAL_PROOF_MIN, socialProofFromUsage } from '@/lib/catalog/data';
import type { CatalogTheme } from '@/lib/catalog/types';
import type { ThemeRecord } from '@/types/dto';

function theme(patch: Partial<CatalogTheme> = {}): CatalogTheme {
  return {
    slug: 'tema-a',
    name: 'Tema A',
    description: 'Deskripsi',
    category: ['minimalis'],
    tier: 'premium',
    badges: [],
    palette: ['#111111'],
    tags: [],
    flexible: true,
    releasedAt: '2026-01-01T00:00:00.000Z',
    usageCount30d: 0,
    sortOrder: 1,
    previewImage: '/p.webp',
    variants: [
      { id: 'a', name: 'A', swatches: ['#111111'], image: '/a.webp', heroImage: '/hero.webp' },
    ],
    opening: 'fade',
    supports: ['cover'],
    ...patch,
  };
}

const NOW = new Date('2026-03-20T00:00:00.000Z');

describe('topThemes', () => {
  it('mengurutkan dari pemakaian 30 hari tertinggi', () => {
    const themes = [
      theme({ slug: 'a', usageCount30d: 2 }),
      theme({ slug: 'b', usageCount30d: 9 }),
      theme({ slug: 'c', usageCount30d: 5 }),
    ];
    expect(topThemes(themes).map((item) => item.slug)).toEqual(['b', 'c', 'a']);
  });

  it('jatuh ke urutan manual bila belum ada pemakaian', () => {
    const themes = [
      theme({ slug: 'manual-2', sortOrder: 2 }),
      theme({ slug: 'manual-1', sortOrder: 1 }),
    ];
    expect(topThemes(themes).map((item) => item.slug)).toEqual(['manual-1', 'manual-2']);
  });

  it('dibatasi sepuluh tema', () => {
    const themes = Array.from({ length: 12 }, (_, index) =>
      theme({ slug: `t${index}`, sortOrder: index, usageCount30d: 12 - index }),
    );
    expect(topThemes(themes)).toHaveLength(10);
  });
});

describe('newReleaseThemes', () => {
  it('hanya tema rilis ≤ 30 hari dan masa depan tidak ikut', () => {
    const themes = [
      theme({ slug: 'baru', releasedAt: '2026-03-10T00:00:00.000Z' }),
      theme({ slug: 'lama', releasedAt: '2025-11-01T00:00:00.000Z' }),
      theme({ slug: 'masa-depan', releasedAt: '2026-06-01T00:00:00.000Z' }),
      theme({ slug: 'tanpa-tanggal', releasedAt: null }),
    ];
    expect(newReleaseThemes(themes, { now: NOW }).map((item) => item.slug)).toEqual(['baru']);
  });

  it('yang lebih baru muncul lebih dulu', () => {
    const themes = [
      theme({ slug: 'lebih-lama', releasedAt: '2026-03-01T00:00:00.000Z' }),
      theme({ slug: 'paling-baru', releasedAt: '2026-03-18T00:00:00.000Z' }),
    ];
    expect(newReleaseThemes(themes, { now: NOW }).map((item) => item.slug)).toEqual([
      'paling-baru',
      'lebih-lama',
    ]);
  });
});

describe('buildCatalogRows', () => {
  const themes = [
    theme({ slug: 'adat-1', category: ['adat'], tags: ['adat'], sortOrder: 1, usageCount30d: 7 }),
    theme({ slug: 'adat-2', category: ['adat'], tags: ['adat'], sortOrder: 2 }),
    theme({ slug: 'mini-1', category: ['minimalis'], sortOrder: 3 }),
    theme({ slug: 'moody', category: ['luxury'], tags: ['gelap'], sortOrder: 4 }),
    theme({ slug: 'royal', category: ['luxury'], tier: 'luxury', sortOrder: 5 }),
    theme({
      slug: 'baru',
      category: ['floral'],
      releasedAt: '2026-03-19T00:00:00.000Z',
      sortOrder: 6,
    }),
  ];

  it('menyusun Top 10, Baru rilis, baris kategori, dan Luxury', () => {
    const rows = buildCatalogRows(themes, { now: NOW });
    const ids = rows.map((row) => row.id);
    expect(ids[0]).toBe('top');
    expect(ids).toContain('baru');
    expect(ids).toContain('kategori-adat');
    expect(ids).toContain('kategori-minimalis');
    expect(ids).toContain('luxury');
  });

  it('Luxury memakai kartu besar dan hanya tier luxury', () => {
    const luxury = buildCatalogRows(themes, { now: NOW }).find((row) => row.id === 'luxury');
    expect(luxury?.variant).toBe('luxury');
    expect(luxury?.themes.map((item) => item.slug)).toEqual(['royal']);
  });

  it('baris kategori membawa filter untuk "Lihat semua"', () => {
    const adat = buildCatalogRows(themes, { now: NOW }).find((row) => row.id === 'kategori-adat');
    expect(adat?.filter).toEqual({ gaya: ['adat'] });
    expect(adat?.themes).toHaveLength(2);
  });

  it('tidak membuat baris kosong', () => {
    const rows = buildCatalogRows(themes, { now: NOW });
    expect(rows.every((row) => row.themes.length > 0)).toBe(true);
    expect(rows.map((row) => row.id)).not.toContain('kategori-game');
  });
});

describe('buildCatalogThemes', () => {
  const records: ThemeRecord[] = [
    {
      id: 't1',
      slug: 'minimal-mono',
      name: 'Minimal Mono',
      description: '',
      category: ['minimalis'],
      tier: 'basic',
      badges: [],
      palette: [],
      previewImage: null,
      isPublished: true,
      sortOrder: 1,
      releasedAt: '2026-01-05T00:00:00.000Z',
      flexible: true,
      usageCount30d: 4,
    },
    {
      id: 't2',
      slug: 'tidak-terbit',
      name: 'Draft',
      description: '',
      category: ['modern'],
      tier: 'basic',
      badges: [],
      palette: [],
      previewImage: null,
      isPublished: false,
      sortOrder: 2,
    },
  ];

  it('hanya tema terbit dan memakai data pemakaian nyata', () => {
    const catalog = buildCatalogThemes(records);
    expect(catalog.map((item) => item.slug)).toEqual(['minimal-mono']);
    expect(catalog[0]?.usageCount30d).toBe(4);
    expect(catalog[0]?.variants.length).toBeGreaterThan(0);
    expect(catalog[0]?.variants[0]?.image).toContain('/themes/minimal-mono/mockups/');
  });

  it('melewati slug yang tidak punya manifest', () => {
    const catalog = buildCatalogThemes([
      { ...(records[0] as ThemeRecord), slug: 'tidak-ada', isPublished: true },
    ]);
    expect(catalog).toEqual([]);
  });
});

describe('socialProofFromUsage', () => {
  it('tidak menampilkan bukti sosial saat pemakaian belum cukup', () => {
    expect(
      socialProofFromUsage([theme({ usageCount30d: 12 }), theme({ slug: 'b', usageCount30d: 8 })]),
    ).toBeNull();
  });

  it('menjumlahkan pemakaian nyata dan tampil saat ambang tercapai', () => {
    expect(
      socialProofFromUsage([theme({ usageCount30d: 60 }), theme({ slug: 'b', usageCount30d: 45 })]),
    ).toEqual({ invitationsLast30d: 105 });
  });

  it('mengabaikan angka negatif', () => {
    expect(socialProofFromUsage([theme({ usageCount30d: -5 })])).toBeNull();
    expect(SOCIAL_PROOF_MIN).toBeGreaterThan(0);
  });
});

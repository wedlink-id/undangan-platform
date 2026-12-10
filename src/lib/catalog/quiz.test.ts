import { describe, expect, it } from 'vitest';
import {
  QUIZ_QUESTIONS,
  isQuizComplete,
  quizFilterHref,
  recommendThemes,
  scoreTheme,
} from '@/lib/catalog/quiz';
import type { CatalogTheme } from '@/lib/catalog/types';

function theme(patch: Partial<CatalogTheme> & { slug: string }): CatalogTheme {
  return {
    name: patch.slug,
    description: 'Deskripsi',
    category: ['minimalis'],
    tier: 'premium',
    badges: [],
    palette: ['#111111'],
    tags: [],
    flexible: true,
    releasedAt: '2026-03-01T00:00:00.000Z',
    usageCount30d: 0,
    sortOrder: 1,
    previewImage: '/themes/x/mockups/a.webp',
    variants: [
      { id: 'a', name: 'A', swatches: ['#111111'], image: '/a.webp', heroImage: '/h.webp' },
    ],
    opening: 'fade',
    supports: ['cover'],
    ...patch,
  };
}

describe('kuis tema', () => {
  it('tiga pertanyaan dengan opsi terdata', () => {
    expect(QUIZ_QUESTIONS.map((q) => q.id)).toEqual(['gaya', 'suasana', 'warna']);
    for (const question of QUIZ_QUESTIONS) {
      expect(question.options.length).toBeGreaterThanOrEqual(4);
      expect(question.options[0]?.label.length).toBeGreaterThan(0);
    }
  });

  it('skor bertambah untuk gaya, warna, dan tag yang cocok', () => {
    const target = theme({ slug: 'adat-jawa', category: ['adat'], tags: ['hangat'] });
    const other = theme({ slug: 'minimal', category: ['minimalis'], tags: ['bersih'] });

    // Hanya menjawab pertanyaan gaya = adat.
    expect(scoreTheme(target, { gaya: 'adat' })).toBe(3);
    expect(scoreTheme(other, { gaya: 'adat' })).toBe(0);

    // Gaya + suasana (tag hangat) → 3 + 2.
    expect(scoreTheme(target, { gaya: 'adat', suasana: 'hangat' })).toBe(5);
  });

  it('warna menjumlahkan poin bila keluarga warna tema cocok', () => {
    const greenTheme = theme({ slug: 'hijau', category: ['floral'], palette: ['#3f6212'] });
    expect(scoreTheme(greenTheme, { warna: 'hijau' })).toBeGreaterThan(0);
    expect(scoreTheme(greenTheme, { warna: 'biru' })).toBe(0);
  });

  it('jawaban kosong tidak memberi skor apa pun', () => {
    const sample = theme({ slug: 'x', category: ['adat'], tags: ['hangat'] });
    expect(scoreTheme(sample, {})).toBe(0);
  });

  it('rekomendasi mengurutkan skor tertinggi lebih dulu', () => {
    const adat = theme({ slug: 'adat', category: ['adat'], tags: ['hangat'] });
    const minimal = theme({ slug: 'minimal', category: ['minimalis'], tags: ['bersih'] });
    const floral = theme({ slug: 'floral', category: ['floral'], tags: ['romantis'] });

    const result = recommendThemes([minimal, floral, adat], { gaya: 'adat', suasana: 'hangat' });
    expect(result[0]?.slug).toBe('adat');
  });

  it('hasil selalu minimal 3 tema walau hanya satu cocok (dilengkapi populer)', () => {
    const adat = theme({ slug: 'adat', category: ['adat'], usageCount30d: 5 });
    const others = [1, 2, 3, 4].map((index) =>
      theme({
        slug: `populer-${index}`,
        category: ['minimalis'],
        usageCount30d: 100 - index,
        sortOrder: index,
      }),
    );

    const result = recommendThemes([adat, ...others], { gaya: 'adat' });
    expect(result.length).toBeGreaterThanOrEqual(3);
    expect(result[0]?.slug).toBe('adat');
    // Pelengkap diambil dari pemakaian tertinggi.
    expect(result.some((entry) => entry.slug.startsWith('populer-'))).toBe(true);
  });

  it('tidak pernah mengembalikan lebih dari batas maksimum', () => {
    const themes = Array.from({ length: 10 }, (_, index) =>
      theme({ slug: `tema-${index}`, category: ['adat'], sortOrder: index }),
    );
    const result = recommendThemes(themes, { gaya: 'adat' });
    expect(result.length).toBeLessThanOrEqual(6);
  });

  it('isQuizComplete hanya benar bila ketiga dimensi dijawab', () => {
    expect(isQuizComplete({ gaya: 'adat' })).toBe(false);
    expect(isQuizComplete({ gaya: 'adat', suasana: 'hangat', warna: 'hijau' })).toBe(true);
  });

  it('quizFilterHref membawa gaya & warna terpilih ke filter katalog', () => {
    const href = quizFilterHref({ gaya: 'floral', warna: 'hijau' });
    expect(href).toContain('gaya=floral');
    expect(href).toContain('warna=hijau');
    expect(href.startsWith('/design?')).toBe(true);
  });

  it('quizFilterHref tanpa jawaban kembali ke katalog', () => {
    expect(quizFilterHref({})).toBe('/design#semua-desain');
  });
});

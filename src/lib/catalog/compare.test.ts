import { describe, expect, it } from 'vitest';
import {
  COMPARE_LIMIT,
  compareSearch,
  parseCompareParam,
  resolveCompareThemes,
  toCompareParam,
  toggleCompare,
} from '@/lib/catalog/compare';
import type { CatalogTheme } from '@/lib/catalog/types';

function theme(slug: string): CatalogTheme {
  return {
    slug,
    name: slug,
    description: '',
    category: ['minimalis'],
    tier: 'premium',
    badges: [],
    palette: ['#111111'],
    tags: [],
    flexible: true,
    releasedAt: null,
    usageCount30d: 0,
    sortOrder: 1,
    previewImage: '/x.webp',
    variants: [],
    opening: 'fade',
    supports: ['cover'],
  };
}

describe('bandingkan tema', () => {
  it('batas 3 tema', () => {
    expect(COMPARE_LIMIT).toBe(3);
  });

  it('parse membuang slug asing, duplikat, dan melebihi batas', () => {
    expect(parseCompareParam('rose-garden,minimal-mono,rose-garden')).toEqual([
      'rose-garden',
      'minimal-mono',
    ]);
    expect(parseCompareParam('a,b,c,d')).toEqual(['a', 'b', 'c']);
    expect(parseCompareParam('BUKAN SLUG!,valid-one')).toEqual(['valid-one']);
    expect(parseCompareParam(undefined)).toEqual([]);
    expect(parseCompareParam(['one', 'two'])).toEqual(['one', 'two']);
  });

  it('serialize stabil dan menghormati batas', () => {
    expect(toCompareParam(['b', 'a', 'b'])).toBe('b,a');
    expect(toCompareParam(['a', 'b', 'c', 'd'])).toBe('a,b,c');
    expect(compareSearch([])).toBe('');
    expect(compareSearch(['a', 'b'])).toBe('?banding=a,b');
  });

  it('toggle menambah, menghapus, dan menolak saat penuh', () => {
    expect(toggleCompare([], 'a')).toEqual({ slugs: ['a'], limited: false });
    expect(toggleCompare(['a', 'b'], 'a')).toEqual({ slugs: ['b'], limited: false });

    const full = toggleCompare(['a', 'b', 'c'], 'd');
    expect(full.limited).toBe(true);
    expect(full.slugs).toEqual(['a', 'b', 'c']);
  });

  it('resolve menghasilkan tema sesuai urutan slug, mengabaikan yang hilang', () => {
    const a = theme('a');
    const b = theme('b');
    const resolved = resolveCompareThemes([a, b], ['b', 'hilang', 'a']);
    expect(resolved.map((entry) => entry.slug)).toEqual(['b', 'a']);
  });
});

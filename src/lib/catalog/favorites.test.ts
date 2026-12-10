import { describe, expect, it } from 'vitest';
import {
  FAVORITES_KEY,
  parseFavorites,
  readFavorites,
  serializeFavorites,
  toggleFavorite,
  writeFavorites,
} from '@/lib/catalog/favorites';

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    dump: () => Object.fromEntries(map),
  };
}

describe('favorit tema', () => {
  it('parse menolak JSON rusak dan tipe salah', () => {
    expect(parseFavorites(null)).toEqual([]);
    expect(parseFavorites('bukan json')).toEqual([]);
    expect(parseFavorites('{"a":1}')).toEqual([]);
    expect(parseFavorites('["ok", 5, "ok", "BUKAN SLUG"]')).toEqual(['ok']);
  });

  it('serialize → parse stabil', () => {
    const slugs = ['rose-garden', 'minimal-mono'];
    expect(parseFavorites(serializeFavorites(slugs))).toEqual(slugs);
  });

  it('toggle menambah lalu menghapus slug yang sama', () => {
    expect(toggleFavorite([], 'rose-garden')).toEqual(['rose-garden']);
    expect(toggleFavorite(['rose-garden'], 'rose-garden')).toEqual([]);
    expect(toggleFavorite([], 'bukan slug!')).toEqual([]);
  });

  it('read/write memakai storage dengan aman', () => {
    const storage = memoryStorage();
    writeFavorites(storage, ['rose-garden']);
    expect(storage.dump()[FAVORITES_KEY]).toBe(serializeFavorites(['rose-garden']));
    expect(readFavorites(storage)).toEqual(['rose-garden']);
  });

  it('storage yang melempar tidak membuat crash', () => {
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(readFavorites(throwing)).toEqual([]);
    expect(() => writeFavorites(throwing, ['a'])).not.toThrow();
    expect(readFavorites(null)).toEqual([]);
  });
});

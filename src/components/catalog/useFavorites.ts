'use client';

import { useCallback, useEffect, useState } from 'react';
import { readFavorites, toggleFavorite, writeFavorites } from '@/lib/catalog/favorites';

/** Nama event internal agar kartu, filter katalog, dan halaman kuis sinkron. */
const EVENT = 'ud:favorites-change';

export interface FavoritesState {
  slugs: string[];
  /** false sampai localStorage terbaca (mencegah hydration mismatch). */
  ready: boolean;
  count: number;
  has: (slug: string) => boolean;
  toggle: (slug: string) => void;
}

/**
 * Hook favorit tema (Fase 26B, docs/22 §2).
 *
 * Sumber kebenaran tetap `localStorage`; hook hanya membacanya setelah mount
 * dan menyinkronkan semua pemakai lewat event ringan. Semua akses storage
 * lewat helper yang menelan error (mode privat / kuota penuh).
 */
export function useFavorites(): FavoritesState {
  const [slugs, setSlugs] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSlugs(readFavorites(window.localStorage));
    setReady(true);
    const sync = () => setSlugs(readFavorites(window.localStorage));
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggle = useCallback((slug: string) => {
    const next = toggleFavorite(readFavorites(window.localStorage), slug);
    writeFavorites(window.localStorage, next);
    setSlugs(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return {
    slugs,
    ready,
    count: slugs.length,
    has: (slug) => ready && slugs.includes(slug),
    toggle,
  };
}

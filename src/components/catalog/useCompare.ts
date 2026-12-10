'use client';

import { useCallback, useEffect, useState } from 'react';
import { COMPARE_LIMIT, parseCompareParam, toggleCompare } from '@/lib/catalog/compare';

/** Kunci localStorage pilihan bandingkan (bukan URL; URL dipakai saat dibagikan). */
const STORAGE_KEY = 'ud:compare';
/** Nama event internal untuk menyinkronkan kartu, bar, dan header. */
const EVENT = 'ud:compare-change';

function read(storage: Storage | null | undefined): string[] {
  if (!storage) return [];
  try {
    return parseCompareParam(storage.getItem(STORAGE_KEY) ?? '');
  } catch {
    return [];
  }
}

function write(storage: Storage | null | undefined, slugs: string[]): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, slugs.join(','));
  } catch {
    // Storage diblokir/penuh: seleksi tetap hidup di state sampai muat ulang.
  }
}

export interface CompareState {
  slugs: string[];
  limit: number;
  has: (slug: string) => boolean;
  toggle: (slug: string) => { limited: boolean };
  clear: () => void;
  /** Tautan halaman perbandingan berisi pilihan saat ini. */
  href: string;
}

/**
 * Pilihan "bandingkan" dipakai lintas komponen (kartu, bar melayang). State
 * disimpan di localStorage dan disinkronkan lewat event ringan, bukan context,
 * supaya kartu di baris berbeda tetap konsisten tanpa membungkus seluruh pohon.
 */
export function useCompare(): CompareState {
  const [slugs, setSlugs] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSlugs(read(window.localStorage));
    setReady(true);
    const sync = () => setSlugs(read(window.localStorage));
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const commit = useCallback((next: string[]) => {
    setSlugs(next);
    write(window.localStorage, next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  const toggle = useCallback(
    (slug: string) => {
      const result = toggleCompare(read(window.localStorage), slug);
      commit(result.slugs);
      return { limited: result.limited };
    },
    [commit],
  );

  const clear = useCallback(() => commit([]), [commit]);

  return {
    slugs,
    limit: COMPARE_LIMIT,
    has: (slug) => ready && slugs.includes(slug),
    toggle,
    clear,
    href: slugs.length > 0 ? `/design/bandingkan?banding=${slugs.join(',')}` : '/design/bandingkan',
  };
}

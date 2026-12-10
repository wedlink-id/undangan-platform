'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getTranslator } from '@/lib/i18n';
import { useCompare } from '@/components/catalog/useCompare';

const t = getTranslator('id');

/**
 * Bar melayang "Bandingkan" (Fase 26B, docs/22 §2).
 *
 * Muncul di katalog dan halaman detail saat pengguna memilih tema. Tautan
 * membawa pilihan ke `/design/bandingkan?banding=…` sehingga tabel bisa
 * dibagikan. Disembunyikan bila belum ada pilihan.
 */
export function CompareBar() {
  const compare = useCompare();
  // Hindari flash sebelum localStorage terbaca.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted || compare.slugs.length === 0) return null;

  return (
    <div
      data-testid="compare-bar"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 backdrop-blur"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 text-sm">
        <p className="text-xs font-medium text-black/70" data-testid="compare-bar-count">
          {t('catalog.compareBar', { count: compare.slugs.length })}
        </p>
        <div className="flex items-center gap-2">
          <Link
            href={compare.href}
            data-testid="compare-bar-open"
            className="min-h-9 rounded-full bg-[#1a1a1a] px-4 py-2 text-xs font-semibold text-white"
          >
            {t('catalog.compareOpen')}
          </Link>
          <button
            type="button"
            onClick={compare.clear}
            data-testid="compare-bar-clear"
            className="min-h-9 rounded-full border border-black/15 px-4 py-2 text-xs font-semibold"
          >
            {t('catalog.compareClear')}
          </button>
        </div>
      </div>
    </div>
  );
}

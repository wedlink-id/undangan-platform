'use client';

import { getTranslator } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useFavorites } from '@/components/catalog/useFavorites';

const t = getTranslator('id');

/**
 * Tombol hati favorit (Fase 26B, docs/22 §2).
 *
 * Menyimpan slug ke `localStorage` (tanpa akun) lewat hook bersama sehingga
 * semua kartu dan filter katalog ikut berubah tanpa muat ulang halaman.
 */
export function FavoriteButton({ slug, className }: { slug: string; className?: string }) {
  const favorites = useFavorites();
  const favorite = favorites.has(slug);

  return (
    <button
      type="button"
      data-testid={`favorite-${slug}`}
      aria-pressed={favorites.ready ? favorite : undefined}
      aria-label={favorite ? t('catalog.favoriteRemove') : t('catalog.favoriteAdd')}
      title={favorite ? t('catalog.favoriteRemove') : t('catalog.favoriteAdd')}
      onClick={() => favorites.toggle(slug)}
      className={cn(
        'flex size-11 items-center justify-center rounded-full bg-white/90 shadow-sm transition-colors focus-visible:ring-2 focus-visible:ring-[#e11d48] focus-visible:ring-offset-1 focus-visible:outline-none',
        favorite ? 'text-[#e11d48]' : 'text-black/45 hover:text-[#e11d48]',
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
        <path
          d="M12 20.3 4.6 13a4.6 4.6 0 1 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 1 1 19.4 13Z"
          fill={favorite ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getTranslator } from '@/lib/i18n';
import type { CatalogRowConfig } from '@/lib/catalog/types';
import { cn } from '@/lib/utils';
import { CatalogCard } from '@/components/catalog/CatalogCard';

const t = getTranslator('id');

/**
 * Carousel baris katalog (docs/12 §2.6): scroll-snap, tombol panah di desktop,
 * geser di HP. Tombol panah bisa diakses keyboard dan disembunyikan saat
 * tidak ada lagi yang bisa digeser.
 */
export function CatalogRow({ row }: { row: CatalogRowConfig }) {
  const scroller = useRef<HTMLUListElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const large = row.variant === 'luxury';

  const sync = useCallback(() => {
    const element = scroller.current;
    if (!element) return;
    setCanPrev(element.scrollLeft > 8);
    setCanNext(element.scrollLeft + element.clientWidth < element.scrollWidth - 8);
    // Baris yang seluruh kartunya sudah muat tidak butuh tombol panah.
    setOverflowing(element.scrollWidth > element.clientWidth + 8);
  }, []);

  useEffect(() => {
    sync();
    const element = scroller.current;
    if (!element) return;
    element.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    return () => {
      element.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [sync]);

  const scrollBy = (direction: 1 | -1) => {
    const element = scroller.current;
    if (!element) return;
    element.scrollBy({
      left: direction * Math.max(element.clientWidth * 0.8, 240),
      behavior: 'smooth',
    });
  };

  const seeAllHref = buildSeeAllHref(row);
  const headingId = `catalog-row-${row.id}-title`;

  return (
    <section data-testid={`catalog-row-${row.id}`} aria-labelledby={headingId} className="relative">
      <header className="mb-3 flex items-end justify-between gap-3">
        <h2
          id={headingId}
          className={cn(
            large ? 'font-script text-primary text-3xl' : 'font-display text-xl sm:text-2xl',
          )}
        >
          {row.title}
        </h2>
        <div className="flex items-center gap-2">
          {seeAllHref ? (
            <a
              href={seeAllHref}
              data-testid={`see-all-${row.id}`}
              className="text-[0.72rem] font-semibold text-[#e11d48] underline underline-offset-4"
            >
              {t('catalog.seeAll')}
            </a>
          ) : null}
          <div className={cn('gap-1 sm:flex', !overflowing && 'hidden')}>
            <button
              type="button"
              aria-label={t('catalog.rowPrev')}
              onClick={() => scrollBy(-1)}
              disabled={!canPrev}
              className="flex size-11 items-center justify-center rounded-full border border-black/10 bg-white text-sm disabled:opacity-35"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label={t('catalog.rowNext')}
              onClick={() => scrollBy(1)}
              disabled={!canNext}
              className="flex size-11 items-center justify-center rounded-full border border-black/10 bg-white text-sm disabled:opacity-35"
            >
              ›
            </button>
          </div>
        </div>
      </header>

      <ul
        ref={scroller}
        tabIndex={0}
        aria-label={row.title}
        className="flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto pb-2 focus-visible:ring-2 focus-visible:ring-[#e11d48] focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        {row.themes.map((theme, index) => (
          <li
            key={theme.slug}
            className={cn(
              'shrink-0 snap-start',
              large
                ? 'w-[17rem] min-w-[17rem] sm:w-[22rem] sm:min-w-[22rem]'
                : 'w-[9.5rem] min-w-[9.5rem] sm:w-[13rem] sm:min-w-[13rem]',
            )}
          >
            <CatalogCard
              theme={theme}
              size={large ? 'large' : 'default'}
              rank={row.id === 'top' ? index + 1 : undefined}
              testIdPrefix={`row-${row.id}-card`}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Tautan "Lihat semua" membawa filter kategori ke halaman utama katalog. */
export function buildSeeAllHref(row: CatalogRowConfig): string | null {
  const params = new URLSearchParams();
  if (row.filter.gaya?.length) params.set('gaya', row.filter.gaya.join(','));
  if (row.filter.paket?.length) params.set('paket', row.filter.paket.join(','));
  if (row.id === 'top' || row.id === 'baru' || params.size === 0) return null;
  return `/design?${params.toString()}#semua-desain`;
}

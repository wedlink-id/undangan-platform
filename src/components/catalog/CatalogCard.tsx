'use client';

// Mockup tema sudah berupa WebP berukuran pas: lewati optimizer Next agar
// tidak ada permintaan gambar yang menggantung (lihat next.config.ts).
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { getTranslator } from '@/lib/i18n';
import type { CatalogTheme } from '@/lib/catalog/types';
import { cn } from '@/lib/utils';

const t = getTranslator('id');

const TIER_LABEL = {
  basic: 'Basic',
  premium: 'Premium',
  eksklusif: 'Eksklusif',
  luxury: 'Luxury',
} as const;

const BADGE_LABEL: Record<string, string> = {
  baru: t('catalog.badgeNew'),
  populer: t('catalog.badgePopular'),
  '3d': t('catalog.badge3d'),
};

export interface CatalogCardProps {
  theme: CatalogTheme;
  /** Kartu besar untuk baris Luxury & hasil pencarian di desktop. */
  size?: 'default' | 'large';
  /** Angka besar outline untuk baris Top 10. */
  rank?: number;
  priority?: boolean;
  /**
   * Awalan test id. Kartu di dalam baris memakai awalan per baris karena satu
   * tema bisa muncul di beberapa baris sekaligus (Top 10 + kategori).
   */
  testIdPrefix?: string;
}

/**
 * Kartu tema katalog (docs/12 §2.7): mockup 3 HP, badge, tier, nama,
 * titik warna varian yang menukar mockup, dan ikon pratinjau cepat.
 */
export function CatalogCard({
  theme,
  size = 'default',
  rank,
  priority = false,
  testIdPrefix = 'design-card',
}: CatalogCardProps) {
  const [variantId, setVariantId] = useState<string | undefined>(theme.variants[0]?.id);
  const activeVariant = theme.variants.find((variant) => variant.id === variantId);
  const image = activeVariant?.image ?? theme.previewImage;
  const large = size === 'large';

  const badges = [
    ...(theme.flexible ? [t('catalog.badgeFlexible')] : []),
    ...theme.badges.map((badge) => BADGE_LABEL[badge] ?? badge),
  ].slice(0, 2);

  return (
    <article
      data-testid={`${testIdPrefix}-${theme.slug}`}
      className={cn(
        'group bg-surface relative flex h-full flex-col overflow-hidden rounded-[20px] border border-black/5 shadow-[0_18px_40px_-32px_rgba(0,0,0,0.5)]',
        large && 'sm:min-w-[22rem]',
      )}
    >
      {typeof rank === 'number' ? (
        <span
          aria-hidden="true"
          className="text-primary/25 pointer-events-none absolute -top-3 left-2 z-10 font-[family-name:var(--f-display)] text-[3.4rem] leading-none font-bold [color:transparent] opacity-70 [-webkit-text-stroke:2px_currentColor]"
          style={{ WebkitTextStrokeColor: 'var(--c-primary, #e11d48)' }}
        >
          {rank}
        </span>
      ) : null}

      <Link
        href={`/design/${theme.slug}`}
        data-testid={`detail-link-${theme.slug}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[#f5f5f4]"
      >
        <Image
          src={image}
          alt={t('catalog.imageAlt', { name: theme.name })}
          fill
          unoptimized
          sizes="(max-width: 640px) 78vw, (max-width: 1024px) 45vw, 320px"
          priority={priority}
          loading={priority ? undefined : 'lazy'}
          className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.02]"
        />
      </Link>

      {/* Badge & ikon pratinjau di luar tautan: nama aksesibel tautan tetap
          berasal dari alt gambar (aturan label-content-name-mismatch). */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 flex max-w-[70%] flex-wrap gap-1">
        {badges.map((badge) => (
          <span
            key={badge}
            className="rounded-full bg-black/75 px-2 py-0.5 text-[0.55rem] font-semibold tracking-wide text-white uppercase"
          >
            {badge}
          </span>
        ))}
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 right-2.5 flex size-7 items-center justify-center rounded-full bg-white/85 shadow-sm"
      >
        <svg viewBox="0 0 24 24" className="size-3.5" fill="none">
          <path
            d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </span>

      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className={cn('font-display leading-tight', large ? 'text-xl' : 'text-base')}>
            <Link href={`/design/${theme.slug}`} className="underline-offset-4 hover:underline">
              {theme.name}
            </Link>
          </h3>
          <span className="text-muted shrink-0 text-[0.58rem] font-semibold tracking-[0.12em] uppercase">
            {TIER_LABEL[theme.tier]}
          </span>
        </div>

        <p className="text-muted line-clamp-2 text-[0.72rem] leading-relaxed">
          {theme.description}
        </p>

        {theme.variants.length > 1 ? (
          <div
            className="mt-auto flex items-center gap-1.5"
            role="group"
            aria-label={t('catalog.variantLabel')}
            data-testid={`variants-${theme.slug}`}
          >
            {theme.variants.map((variant) => {
              const active = (variantId ?? theme.variants[0]?.id) === variant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  aria-label={`${t('catalog.variantLabel')}: ${variant.name}`}
                  aria-pressed={active}
                  data-testid={`${testIdPrefix}-${theme.slug}-variant-${variant.id}`}
                  onClick={() => setVariantId(variant.id)}
                  className="flex size-6 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'size-4 rounded-full border transition-transform',
                      active ? 'scale-110 border-black/60' : 'border-black/15',
                    )}
                    style={{ backgroundColor: variant.swatches[0] ?? theme.palette[0] }}
                  />
                </button>
              );
            })}
          </div>
        ) : (
          <span className="mt-auto" />
        )}

        <div className="flex gap-1.5 pt-1">
          <Link
            href={`/design/coba/${theme.slug}${activeVariant ? `?varian=${activeVariant.id}` : ''}`}
            data-testid={`try-${theme.slug}`}
            className="rounded-xl bg-[#e11d48] px-2.5 py-1.5 text-[0.68rem] font-semibold text-white"
          >
            {t('catalog.tryNow')}
          </Link>
          <Link
            href={`/design/${theme.slug}`}
            className="rounded-xl border border-black/10 bg-white px-2.5 py-1.5 text-[0.68rem] font-semibold"
          >
            {t('catalog.detailLink')}
          </Link>
        </div>
      </div>
    </article>
  );
}

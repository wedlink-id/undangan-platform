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

/**
 * Galeri mockup + pemilih varian di halaman detail tema (docs/12 §2.8).
 * Galeri memakai mockup per varian; pilihan varian ikut dikirim ke halaman
 * demo lewat `?varian=`.
 */
export function ThemeGallery({ theme }: { theme: CatalogTheme }) {
  const [variantId, setVariantId] = useState(theme.variants[0]?.id);
  const active = theme.variants.find((variant) => variant.id === variantId) ?? theme.variants[0];

  return (
    <div className="space-y-4">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[24px] border border-black/5 bg-[#f5f5f4]">
        <Image
          src={active?.image ?? theme.previewImage}
          alt={t('catalog.imageAlt', { name: theme.name })}
          fill
          unoptimized
          sizes="(max-width: 768px) 100vw, 640px"
          priority
          className="object-cover"
          data-testid="detail-mockup"
        />
      </div>

      {theme.variants.length > 1 ? (
        <div
          role="group"
          aria-label={t('catalog.variantLabel')}
          className="flex flex-wrap gap-2"
          data-testid="detail-variants"
        >
          {theme.variants.map((variant) => {
            const selected = (active?.id ?? '') === variant.id;
            return (
              <button
                key={variant.id}
                type="button"
                aria-pressed={selected}
                data-testid={`detail-variant-${variant.id}`}
                onClick={() => setVariantId(variant.id)}
                className={cn(
                  'flex min-h-11 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors',
                  selected ? 'border-black/70 bg-white' : 'border-black/10 bg-white/70',
                )}
              >
                <span className="flex gap-1" aria-hidden="true">
                  {variant.swatches.slice(0, 3).map((color) => (
                    <span
                      key={color}
                      className="size-3 rounded-full border border-black/10"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </span>
                {variant.name}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2 pt-1">
        <Link
          href={`/design/coba/${theme.slug}${active ? `?varian=${active.id}` : ''}`}
          data-testid="detail-try"
          className="rounded-2xl bg-[#e11d48] px-5 py-2.5 text-sm font-semibold text-white"
        >
          {t('catalog.tryNow')}
        </Link>
        <Link
          href={`/configuration/new?theme=${theme.slug}`}
          data-testid="detail-create"
          className="rounded-2xl border border-black/15 bg-white px-5 py-2.5 text-sm font-semibold"
        >
          {t('catalog.createWithTheme')}
        </Link>
      </div>
    </div>
  );
}

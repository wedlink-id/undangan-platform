'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';

export interface CatalogVariant {
  id: string;
  name: string;
  swatches: string[];
  image: string;
}

export interface CatalogTheme {
  slug: string;
  name: string;
  description: string;
  category: string[];
  tier: 'basic' | 'premium' | 'eksklusif' | 'luxury';
  badges: string[];
  palette: string[];
  opening: string;
  supports: string[];
  /** Mockup kartu 3 HP varian pertama (docs/12 §5). */
  previewImage: string;
  variants: CatalogVariant[];
}

const CATEGORIES = [
  'semua',
  'adat',
  'islami',
  'floral',
  'minimalis',
  'luxury',
  'vintage',
  'modern',
];
const TIERS = ['semua', 'basic', 'premium', 'eksklusif', 'luxury'] as const;

const TIER_LABEL = {
  basic: 'Basic',
  premium: 'Premium',
  eksklusif: 'Eksklusif',
  luxury: 'Luxury',
} as const;

const BADGE_LABEL: Record<string, string> = {
  baru: 'Baru rilis',
  populer: 'Populer',
  '3d': '3D',
};

export function DesignCatalog({ themes }: { themes: CatalogTheme[] }) {
  const [variantBySlug, setVariantBySlug] = useState<Record<string, string>>({});
  const [category, setCategory] = useState('semua');
  const [tier, setTier] = useState<(typeof TIERS)[number]>('semua');
  const [color, setColor] = useState('');
  const [openInfo, setOpenInfo] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      themes.filter((theme) => {
        if (category !== 'semua' && !theme.category.includes(category)) return false;
        if (tier !== 'semua' && theme.tier !== tier) return false;
        if (
          color &&
          !theme.palette.some((entry) => entry.toLowerCase().includes(color.toLowerCase()))
        )
          return false;
        return true;
      }),
    [themes, category, tier, color],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2" data-testid="design-filters">
        <select
          aria-label="Filter kategori"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs"
        >
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item === 'semua' ? 'Semua kategori' : item}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter paket"
          value={tier}
          onChange={(event) => setTier(event.target.value as (typeof TIERS)[number])}
          className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs"
        >
          {TIERS.map((item) => (
            <option key={item} value={item}>
              {item === 'semua' ? 'Semua paket' : TIER_LABEL[item]}
            </option>
          ))}
        </select>
        <input
          aria-label="Filter warna"
          placeholder="#e11d48"
          value={color}
          onChange={(event) => setColor(event.target.value)}
          className="w-32 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs"
        />
        <span className="text-muted text-xs">{filtered.length} desain</span>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="design-grid">
        {filtered.map((theme) => (
          <li
            key={theme.slug}
            data-testid={`design-card-${theme.slug}`}
            className="bg-surface rounded-card overflow-hidden border border-black/5 shadow-sm"
          >
            <div className="relative h-44 w-full overflow-hidden bg-[#f5f5f4]">
              <Image
                src={
                  theme.variants.find((variant) => variant.id === variantBySlug[theme.slug])
                    ?.image ?? theme.previewImage
                }
                alt={`Mockup ${theme.name}`}
                fill
                sizes="(max-width: 640px) 100vw, 320px"
                className="object-cover"
              />
              <span className="font-script absolute bottom-3 left-3 rounded-full bg-white/85 px-2 py-0.5 text-[0.65rem] text-black/70">
                {theme.name}
              </span>
              <span className="absolute top-3 right-3 flex gap-1">
                {theme.badges.map((badge) => (
                  <span
                    key={badge}
                    className="rounded-full bg-black/75 px-2 py-0.5 text-[0.55rem] font-semibold tracking-wide text-white uppercase"
                  >
                    {BADGE_LABEL[badge] ?? badge}
                  </span>
                ))}
              </span>
            </div>

            {theme.variants.length > 1 ? (
              <div
                className="flex items-center gap-1.5 px-4 pt-3"
                data-testid={`variants-${theme.slug}`}
              >
                {theme.variants.map((variant) => {
                  const active =
                    (variantBySlug[theme.slug] ?? theme.variants[0]?.id) === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      aria-label={`Warna ${variant.name}`}
                      aria-pressed={active}
                      data-testid={`variant-${theme.slug}-${variant.id}`}
                      onClick={() =>
                        setVariantBySlug((current) => ({ ...current, [theme.slug]: variant.id }))
                      }
                      className={cn(
                        'size-4 rounded-full border transition-transform',
                        active ? 'scale-110 border-black/60' : 'border-black/15 hover:scale-105',
                      )}
                      style={{ backgroundColor: variant.swatches[0] ?? theme.palette[0] }}
                    />
                  );
                })}
              </div>
            ) : null}

            <div className="space-y-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg leading-tight">{theme.name}</h3>
                <span className="text-muted text-[0.6rem] font-semibold tracking-wide uppercase">
                  {TIER_LABEL[theme.tier]}
                </span>
              </div>
              <p className="text-muted text-xs leading-relaxed">{theme.description}</p>

              <div className="flex flex-wrap gap-1">
                {theme.category.map((item) => (
                  <span
                    key={item}
                    className="rounded-full bg-black/[0.04] px-2 py-0.5 text-[0.6rem] capitalize"
                  >
                    {item}
                  </span>
                ))}
              </div>

              <div className="flex gap-2 pt-1">
                <Link
                  href={`/design/coba/${theme.slug}`}
                  data-testid={`try-${theme.slug}`}
                  className="rounded-xl bg-gradient-to-r from-[#e11d48] to-[#fb7185] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Coba langsung
                </Link>
                <button
                  type="button"
                  onClick={() => setOpenInfo(openInfo === theme.slug ? null : theme.slug)}
                  aria-expanded={openInfo === theme.slug}
                  className="rounded-xl border border-black/10 bg-white px-3 py-1.5 text-xs font-semibold"
                >
                  Info desain
                </button>
              </div>

              {openInfo === theme.slug ? (
                <div
                  className="space-y-1 rounded-xl bg-black/[0.03] p-2 text-[0.68rem]"
                  data-testid="design-info"
                >
                  <p>
                    <strong>Pembuka:</strong> {theme.opening}
                  </p>
                  <p>
                    <strong>Section:</strong> {theme.supports.length} bagian
                  </p>
                  <p>
                    <strong>Palet:</strong> {theme.palette.join(', ')}
                  </p>
                  <p className="text-muted">
                    Ingin ubah warna, font, dan urutan? Semua bisa diatur setelah undangan dibuat.
                  </p>
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      {filtered.length === 0 ? (
        <p className={cn('text-muted text-sm')}>Tidak ada desain yang cocok. Coba hapus filter.</p>
      ) : null}
    </div>
  );
}

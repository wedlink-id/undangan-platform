import type { CatalogTheme } from '@/lib/catalog/types';
import type { ShowcaseItem } from '@/components/marketing/home/ShowcaseSection';
import type { FeaturedTheme } from '@/components/marketing/home/FeaturedSection';
import type { HeroMockup } from '@/components/marketing/home/HeroSection';
import type { MarqueeItem } from '@/components/marketing/home/MarqueeSection';

/**
 * Bentuk data katalog untuk section beranda. Hanya field yang aman ditampilkan
 * dan sudah ada di katalog; tidak ada angka atau nama klien yang dikarang.
 */
export function toHeroMockup(theme: CatalogTheme): HeroMockup {
  const variant = theme.variants[0];
  return {
    slug: theme.slug,
    name: theme.name,
    image: variant?.heroImage ?? theme.previewImage,
    variant: variant?.name ?? '',
    variantId: variant?.id ?? '',
  };
}

export function toMarqueeItem(theme: CatalogTheme): MarqueeItem {
  return {
    id: theme.slug,
    label: theme.name,
    image: theme.variants[0]?.image ?? theme.previewImage,
  };
}

export function toShowcaseItem(theme: CatalogTheme): ShowcaseItem {
  const variant = theme.variants[0];
  return {
    slug: theme.slug,
    name: theme.name,
    description: theme.description,
    image: variant?.image ?? theme.previewImage,
    variant: variant ? `${variant.name} · ${theme.tier}` : theme.tier,
  };
}

export function toFeaturedTheme(theme: CatalogTheme): FeaturedTheme {
  return {
    slug: theme.slug,
    name: theme.name,
    description: theme.description,
    tier: theme.tier,
    image: theme.variants[0]?.image ?? theme.previewImage,
    // Nama contoh memakai data demo resmi platform (Laras & Bima), bukan nama klien.
    womanName: 'Laras',
    manName: 'Bima',
    tags: theme.tags,
    category: theme.category,
    badges: theme.badges,
  };
}

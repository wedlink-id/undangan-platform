import type { CatalogTheme } from '@/lib/catalog/types';
import type { ShowcaseItem } from '@/components/marketing/home/ShowcaseSection';
import type { FeaturedTheme } from '@/components/marketing/home/FeaturedSection';
import type { HeroMockup, HeroPalette } from '@/components/marketing/home/HeroSection';
import type { MarqueeItem } from '@/components/marketing/home/MarqueeSection';

/** Peta kanal RGB (0..255) dari hex 3/6 digit. Bukan hex → null. */
function parseHex(hex: string): [number, number, number] | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const raw = match[1] ?? '';
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((char) => char + char)
          .join('')
      : raw;
  if (full.length !== 6) return null;
  const channel = (index: number) => parseInt(full.slice(index * 2, index * 2 + 2), 16);
  return [channel(0), channel(1), channel(2)];
}

/** Luminansi relatif hex (0..1). Nilai bukan hex → null. */
function luminance(hex: string): number | null {
  const rgb = parseHex(hex);
  if (!rgb) return null;
  const linear = (value: number) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  const [r = 0, g = 0, b = 0] = rgb;
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** Rasio kontras WCAG antara dua warna latar (1..21). */
function contrast(a: string, b: string): number {
  const first = luminance(a) ?? 0;
  const second = luminance(b) ?? 0;
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

const SAFE_PRIMARY = '#b8385b';
const LIGHT_BG = '#fffaf9';

/** Campur warna hex dengan putih (0..1) untuk aksen lembut dari tema 2 warna. */
function mixWithWhite(hex: string, amount: number): string {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  const channel = (value: number) =>
    Math.round(value + (255 - value) * amount)
      .toString(16)
      .padStart(2, '0');
  return `#${rgb.map(channel).join('')}`;
}

/**
 * Palet tema → token pratinjau hero (`primary`, `accent`, `bg`, `onBg`).
 * Manifest tema memakai 2–3 warna: [primary, accent?, bg?]. Warna terang
 * terakhir dianggap latar; tema gelap memakai latar gelapnya sendiri agar
 * siluet dan nama tetap kontras, bukan dipaksa ke krem.
 */
export function heroPalette(colors: string[]): HeroPalette {
  const valid = colors
    .map((hex) => ({ hex, lum: luminance(hex) }))
    .filter((entry): entry is { hex: string; lum: number } => entry.lum !== null);
  const bg = valid[valid.length - 1]?.hex ?? LIGHT_BG;
  let primary = valid[0]?.hex ?? SAFE_PRIMARY;
  if (contrast(primary, bg) < 2.5) primary = SAFE_PRIMARY;
  // Tema 2 warna ([primary, bg]) tidak punya aksen sendiri → turunkan aksen
  // lembut dari primary agar ornamen tidak menjadi bidang gelap pekat.
  let accent = valid.length >= 3 ? (valid[1]?.hex ?? primary) : mixWithWhite(primary, 0.45);
  if (contrast(accent, bg) < 1.5) accent = primary;
  const onBg = contrast('#2a1f23', bg) >= contrast('#fdf8f2', bg) ? '#2a1f23' : '#fdf8f2';
  return { primary, accent, bg, onBg };
}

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
    palette: heroPalette(theme.palette),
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

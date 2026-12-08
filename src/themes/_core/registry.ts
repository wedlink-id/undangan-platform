import type { ThemeManifest, ThemeModule } from '@/themes/_core/contract';
import { manifest as minimalMonoManifest } from '@/themes/minimal-mono/manifest';
import { manifest as roseGardenManifest } from '@/themes/rose-garden/manifest';
import { manifest as vintageLetterManifest } from '@/themes/vintage-letter/manifest';
import { manifest as islamiGeometricManifest } from '@/themes/islami-geometric/manifest';
import { manifest as javaneseBatikManifest } from '@/themes/javanese-batik/manifest';
import { manifest as baliOrnamentManifest } from '@/themes/bali-ornament/manifest';
import { manifest as royalGoldManifest } from '@/themes/royal-gold/manifest';
import { manifest as darkMoodyManifest } from '@/themes/dark-moody/manifest';
import { manifest as koreanPolaroidManifest } from '@/themes/korean-polaroid/manifest';
import { manifest as starryNightManifest } from '@/themes/starry-night/manifest';
import { manifest as beachSunsetManifest } from '@/themes/beach-sunset/manifest';
import { manifest as rusticWoodManifest } from '@/themes/rustic-wood/manifest';

/**
 * Registry tema.
 * - Manifest diimpor statis (metadata ringan untuk katalog/filter).
 * - Komponen section di-lazy import lewat `loadTheme` supaya chunk tema tidak
 *   masuk bundle awal halaman undangan (docs/06 §5).
 */

export const THEME_MANIFESTS: Record<string, ThemeManifest> = {
  [minimalMonoManifest.slug]: minimalMonoManifest,
  [roseGardenManifest.slug]: roseGardenManifest,
  [vintageLetterManifest.slug]: vintageLetterManifest,
  [islamiGeometricManifest.slug]: islamiGeometricManifest,
  [javaneseBatikManifest.slug]: javaneseBatikManifest,
  [baliOrnamentManifest.slug]: baliOrnamentManifest,
  [royalGoldManifest.slug]: royalGoldManifest,
  [darkMoodyManifest.slug]: darkMoodyManifest,
  [koreanPolaroidManifest.slug]: koreanPolaroidManifest,
  [starryNightManifest.slug]: starryNightManifest,
  [beachSunsetManifest.slug]: beachSunsetManifest,
  [rusticWoodManifest.slug]: rusticWoodManifest,
};

export const THEME_SLUGS: string[] = Object.keys(THEME_MANIFESTS);

/**
 * Slug lama yang tetap harus hidup untuk undangan yang sudah beredar
 * (docs/12 adendum: burgundy-vintage digantikan keluarga vintage-letter).
 * Data undangan tidak diubah: hanya nama tema yang dipetakan saat render.
 */
export const THEME_ALIASES: Record<string, string> = {
  'burgundy-vintage': 'vintage-letter',
};

/** Semua slug yang boleh dipakai (tema aktif + alias lama). */
export const ALL_THEME_SLUGS: string[] = [...THEME_SLUGS, ...Object.keys(THEME_ALIASES)];

export const DEFAULT_THEME_SLUG = 'minimal-mono';

const LOADERS: Record<string, () => Promise<ThemeModule>> = {
  'minimal-mono': () => import('@/themes/minimal-mono').then((loaded) => loaded.default),
  'rose-garden': () => import('@/themes/rose-garden').then((loaded) => loaded.default),
  'vintage-letter': () => import('@/themes/vintage-letter').then((loaded) => loaded.default),
  'islami-geometric': () => import('@/themes/islami-geometric').then((loaded) => loaded.default),
  'javanese-batik': () => import('@/themes/javanese-batik').then((loaded) => loaded.default),
  'bali-ornament': () => import('@/themes/bali-ornament').then((loaded) => loaded.default),
  'royal-gold': () => import('@/themes/royal-gold').then((loaded) => loaded.default),
  'dark-moody': () => import('@/themes/dark-moody').then((loaded) => loaded.default),
  'korean-polaroid': () => import('@/themes/korean-polaroid').then((loaded) => loaded.default),
  'starry-night': () => import('@/themes/starry-night').then((loaded) => loaded.default),
  'beach-sunset': () => import('@/themes/beach-sunset').then((loaded) => loaded.default),
  'rustic-wood': () => import('@/themes/rustic-wood').then((loaded) => loaded.default),
};

const cache = new Map<string, ThemeModule>();

export function normalizeThemeSlug(slug: string | null | undefined): string {
  if (!slug) return DEFAULT_THEME_SLUG;
  const resolved = THEME_ALIASES[slug] ?? slug;
  return resolved in LOADERS ? resolved : DEFAULT_THEME_SLUG;
}

export function getThemeManifest(slug: string): ThemeManifest {
  return THEME_MANIFESTS[normalizeThemeSlug(slug)] ?? minimalMonoManifest;
}

/** True untuk tema aktif maupun slug lama yang di-alias. */
export function hasTheme(slug: string): boolean {
  return slug in LOADERS || slug in THEME_ALIASES;
}

/** Tema yang sudah dimuat sebelumnya (mencegah kedip saat remount/StrictMode). */
export function peekTheme(slug: string): ThemeModule | null {
  return cache.get(normalizeThemeSlug(slug)) ?? null;
}

/** Muat tema (lazy). Hasil di-cache per slug untuk navigasi berikutnya. */
export async function loadTheme(slug: string): Promise<ThemeModule> {
  const key = normalizeThemeSlug(slug);
  const cached = cache.get(key);
  if (cached) return cached;

  const loader = LOADERS[key] ?? LOADERS[DEFAULT_THEME_SLUG];
  if (!loader) throw new Error(`Tema "${slug}" tidak tersedia.`);
  const loaded = await loader();
  cache.set(key, loaded);
  return loaded;
}

import type { CatalogTheme } from '@/lib/catalog/types';

/**
 * Bandingkan tema (Fase 26B, docs/22 §2).
 *
 * Maksimal 3 tema, dan state disimpan di URL (`?banding=slug1,slug2,slug3`)
 * supaya tabel perbandingan bisa dibagikan. Semua fungsi murni agar bisa
 * diuji; komponen cukup memanggil `toggleCompare` lalu menulis URL baru.
 */

export const COMPARE_LIMIT = 3;

/** Slug valid untuk perbandingan: huruf kecil, angka, tanda hubung. */
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** Baca daftar slug dari string `?banding=` (koma), buang duplikat & asing. */
export function parseCompareParam(raw: string | string[] | undefined): string[] {
  const text = Array.isArray(raw) ? raw.join(',') : (raw ?? '');
  const seen = new Set<string>();
  for (const part of text.split(',')) {
    const slug = part.trim().toLowerCase();
    if (!slug || !SLUG_RE.test(slug) || seen.has(slug)) continue;
    seen.add(slug);
    if (seen.size >= COMPARE_LIMIT) break;
  }
  return [...seen];
}

/** Daftar slug → nilai parameter `banding` (atau '' bila kosong). */
export function toCompareParam(slugs: string[]): string {
  const clean = [...new Set(slugs.filter((slug) => SLUG_RE.test(slug)))].slice(0, COMPARE_LIMIT);
  return clean.join(',');
}

/** Query string lengkap dari daftar slug (`?banding=a,b` atau ''). */
export function compareSearch(slugs: string[]): string {
  const value = toCompareParam(slugs);
  return value ? `?banding=${value}` : '';
}

export interface ToggleResult {
  slugs: string[];
  /** true bila penambahan ditolak karena batas 3 tercapai. */
  limited: boolean;
}

/** Tambah/hapus satu slug, hormati batas `COMPARE_LIMIT`. */
export function toggleCompare(current: string[], slug: string): ToggleResult {
  const clean = current.filter((item) => item !== slug);
  if (clean.length !== current.length) {
    return { slugs: clean, limited: false };
  }
  if (current.length >= COMPARE_LIMIT) {
    return { slugs: current.slice(0, COMPARE_LIMIT), limited: true };
  }
  return { slugs: [...current, slug].slice(0, COMPARE_LIMIT), limited: false };
}

/** Ambil tema (urut sesuai slug di URL), abaikan slug yang tidak ada. */
export function resolveCompareThemes(themes: CatalogTheme[], slugs: string[]): CatalogTheme[] {
  const bySlug = new Map(themes.map((theme) => [theme.slug, theme]));
  return slugs
    .map((slug) => bySlug.get(slug))
    .filter((theme): theme is CatalogTheme => Boolean(theme));
}

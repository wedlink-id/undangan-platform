import type { CatalogTheme } from '@/lib/catalog/types';

/**
 * Portofolio publik (docs/14 §4).
 *
 * ATURAN DATA: portofolio hanya berisi undangan yang kita punya izinnya. Saat
 * ini yang memenuhi syarat adalah **undangan demo milik platform sendiri**
 * (pasangan fiktif Laras & Bima). Tidak ada nama klien, kota, atau kutipan yang
 * dikarang: kota & tanggal diambil dari data acara demo, dan setiap kartu
 * diberi label "Contoh undangan".
 */
export interface PortfolioItem {
  /** Kode pratinjau: slug tema (dipakai /portofolio/preview/[kode]). */
  code: string;
  slug: string;
  themeName: string;
  family: string;
  categories: string[];
  city: string;
  dateLabel: string;
  coupleLabel: string;
  image: string;
  colors: string[];
  /** Selalu true sampai ada izin klien nyata. */
  isExample: true;
}

export const PORTFOLIO_LABEL = {
  title: 'Portofolio',
  titleAccent: 'undangan yang sudah dibuat',
  lead: 'Kumpulan contoh undangan dari platform ini. Kartu bertanda "Contoh undangan" adalah undangan demo resmi kami, bukan undangan klien.',
  emptyFilter: 'Belum ada contoh dengan filter itu. Coba pilih "Semua".',
  exampleBadge: 'Contoh undangan',
  preview: 'Lihat pratinjau',
  soon: 'Portofolio klien (dengan izin tertulis) menyusul.',
} as const;

export interface PortfolioFilters {
  kategori: string;
  kota: string;
}

export const EMPTY_PORTFOLIO_FILTERS: PortfolioFilters = { kategori: 'semua', kota: 'semua' };

export function parsePortfolioFilters(
  params: Record<string, string | string[] | undefined>,
): PortfolioFilters {
  const single = (value: string | string[] | undefined): string =>
    (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
  return {
    kategori: single(params.kategori) || 'semua',
    kota: single(params.kota) || 'semua',
  };
}

export function portfolioCities(items: PortfolioItem[]): string[] {
  return [...new Set(items.map((item) => item.city))].sort();
}

export function portfolioCategories(items: PortfolioItem[]): string[] {
  return [...new Set(items.flatMap((item) => item.categories))].sort();
}

export function filterPortfolio(
  items: PortfolioItem[],
  filters: PortfolioFilters,
): PortfolioItem[] {
  return items.filter((item) => {
    const byCategory =
      filters.kategori === 'semua' ||
      item.categories.includes(filters.kategori) ||
      item.family === filters.kategori;
    const byCity = filters.kota === 'semua' || item.city === filters.kota;
    return byCategory && byCity;
  });
}

export function toPortfolioFiltersString(filters: PortfolioFilters): string {
  const parts: string[] = [];
  if (filters.kategori !== 'semua') parts.push(`kategori=${encodeURIComponent(filters.kategori)}`);
  if (filters.kota !== 'semua') parts.push(`kota=${encodeURIComponent(filters.kota)}`);
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

export const DEMO_COUPLE = 'Laras & Bima';

/**
 * Satu entri per tema terbit dari data demo. Gambar memakai mockup tema asli,
 * kota/tanggal memakai data acara demo (`bandung`, `2027-06-12`).
 */
export function buildPortfolioThemes(
  themes: CatalogTheme[],
  demo: { city: string; dateLabel: string },
): PortfolioItem[] {
  return themes.map((theme) => ({
    code: theme.slug,
    slug: theme.slug,
    themeName: theme.name,
    family: theme.category[0] ?? 'lainnya',
    categories: [...new Set([...theme.category, ...theme.tags])],
    city: demo.city,
    dateLabel: demo.dateLabel,
    coupleLabel: DEMO_COUPLE,
    image: theme.variants[0]?.image ?? theme.previewImage,
    colors: theme.palette,
    isExample: true,
  }));
}

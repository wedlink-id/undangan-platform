import { COLOR_CHIPS, COLOR_IDS, colorFamilies, type ColorFamilyId } from '@/lib/catalog/colors';
import type { CatalogTheme } from '@/lib/catalog/types';

/**
 * Logika murni katalog publik (docs/12 §2.1–2.2): chip filter multi-pilih,
 * pencarian, dan state URL `?gaya=&paket=&q=` yang bisa dibagikan.
 * Semua fungsi di sini defensif terhadap input asing dari query string.
 */

export type CatalogTab = 'pernikahan' | 'acara-lain';

export interface GayaChip {
  id: string;
  label: string;
  /** Chip "Semua" mengosongkan pilihan. */
  clear?: boolean;
  group: 'gaya' | 'paket';
}

/** Chip gaya (docs/12 §2.2) — urutan sesuai dokumen. */
export const GAYA_CHIPS: GayaChip[] = [
  { id: 'semua', label: 'Semua', clear: true, group: 'gaya' },
  { id: 'fleksibel', label: 'Desain fleksibel', group: 'gaya' },
  { id: 'adat', label: 'Adat', group: 'gaya' },
  { id: 'minimalis', label: 'Minimalis', group: 'gaya' },
  { id: 'floral', label: 'Floral', group: 'gaya' },
  { id: 'elegan', label: 'Elegan', group: 'gaya' },
  { id: 'islami', label: 'Islami', group: 'gaya' },
  { id: 'vintage', label: 'Vintage', group: 'gaya' },
  { id: 'animasi-3d', label: 'Animasi & 3D', group: 'gaya' },
  { id: 'game', label: 'Game', group: 'gaya' },
  { id: 'dark', label: 'Dark & moody', group: 'gaya' },
];

/** Chip paket (docs/12 §2.2). */
export const PAKET_CHIPS: GayaChip[] = [
  { id: 'basic', label: 'Basic', group: 'paket' },
  { id: 'premium', label: 'Premium', group: 'paket' },
  { id: 'eksklusif', label: 'Eksklusif', group: 'paket' },
  { id: 'luxury', label: 'Luxury', group: 'paket' },
];

const GAYA_IDS = new Set(GAYA_CHIPS.filter((chip) => !chip.clear).map((chip) => chip.id));
const PAKET_IDS = new Set(PAKET_CHIPS.map((chip) => chip.id));

export interface CatalogFilters {
  tab: CatalogTab;
  gaya: string[];
  /** Keluarga warna (docs/21 §1): ditautkan dari tag warna halaman detail tema. */
  warna: string[];
  paket: string[];
  q: string;
  /** Hanya tampilkan tema yang disimpan di favorit (localStorage, Fase 26B). */
  favorit?: boolean;
}

export const EMPTY_FILTERS: CatalogFilters = {
  tab: 'pernikahan',
  gaya: [],
  warna: [],
  paket: [],
  q: '',
  favorit: false,
};

function splitList(value: unknown): string[] {
  if (typeof value !== 'string' || value.length === 0) return [];
  return value
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

/** Baca query string (Next `searchParams`) → filter yang aman dipakai. */
export function parseCatalogSearch(
  input: Record<string, string | string[] | undefined> | URLSearchParams,
): CatalogFilters {
  const get = (key: string): string | string[] | undefined =>
    input instanceof URLSearchParams ? (input.get(key) ?? undefined) : input[key];

  const asText = (value: string | string[] | undefined): string | undefined =>
    Array.isArray(value) ? value.join(',') : value;
  const rawGaya = splitList(asText(get('gaya')));
  const rawWarna = splitList(asText(get('warna')));
  const rawPaket = splitList(asText(get('paket')));
  const tabRaw = get('tab');
  const tabValue = Array.isArray(tabRaw) ? tabRaw[0] : tabRaw;

  const qRaw = get('q');
  const qValue = Array.isArray(qRaw) ? qRaw[0] : qRaw;

  return {
    tab: tabValue === 'acara-lain' ? 'acara-lain' : 'pernikahan',
    gaya: [...new Set(rawGaya.filter((id) => GAYA_IDS.has(id)))],
    warna: [...new Set(rawWarna.filter((id) => COLOR_IDS.has(id)))],
    paket: [...new Set(rawPaket.filter((id) => PAKET_IDS.has(id)))],
    q: (qValue ?? '').trim().slice(0, 60),
    favorit: get('favorit') === '1',
  };
}

/** Filter → query string stabil (tanpa parameter kosong) untuk dibagikan. */
export function toCatalogSearch(filters: CatalogFilters): string {
  // Disusun manual supaya koma tetap terbaca di URL yang dibagikan
  // (?gaya=adat,islami) dan urutannya stabil.
  const parts: string[] = [];
  if (filters.tab === 'acara-lain') parts.push('tab=acara-lain');
  if (filters.gaya.length > 0) parts.push(`gaya=${[...filters.gaya].sort().join(',')}`);
  if (filters.warna.length > 0) parts.push(`warna=${[...filters.warna].sort().join(',')}`);
  if (filters.paket.length > 0) parts.push(`paket=${[...filters.paket].sort().join(',')}`);
  if (filters.q) parts.push(`q=${encodeURIComponent(filters.q)}`);
  if (filters.favorit) parts.push('favorit=1');
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

export function isFilterActive(filters: CatalogFilters): boolean {
  return (
    filters.gaya.length > 0 ||
    filters.warna.length > 0 ||
    filters.paket.length > 0 ||
    filters.q.length > 0 ||
    Boolean(filters.favorit)
  );
}

/** Pencarian bebas: nama, tag, warna (palet & swatch varian), deskripsi. */
export function themeMatchesQuery(theme: CatalogTheme, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [
    theme.slug,
    theme.name,
    theme.description,
    ...theme.tags,
    ...theme.category,
    ...theme.palette,
    ...theme.variants.flatMap((variant) => [variant.name, ...variant.swatches]),
  ]
    .join(' ')
    .toLowerCase();
  return needle.split(/\s+/).every((word) => haystack.includes(word));
}

/** Semua keluarga warna yang dipakai tema (palet + swatch varian). */
export function themeColorFamilies(theme: CatalogTheme): ColorFamilyId[] {
  return colorFamilies([
    ...theme.palette,
    ...theme.variants.flatMap((variant) => variant.swatches),
  ]);
}

/** Satu chip warna cocok? */
export function themeMatchesWarna(theme: CatalogTheme, warna: string): boolean {
  return (themeColorFamilies(theme) as string[]).includes(warna);
}

/** Satu chip gaya cocok? */
export function themeMatchesGaya(theme: CatalogTheme, gaya: string): boolean {
  switch (gaya) {
    case 'fleksibel':
      return theme.flexible;
    case 'elegan':
      return theme.category.includes('luxury');
    case 'dark':
      return theme.tags.some((tag) => tag === 'gelap') || theme.category.includes('dark');
    case 'animasi-3d':
      return theme.badges.includes('3d') || theme.tags.some((tag) => tag === 'animasi');
    default:
      return theme.category.includes(gaya) || theme.tags.includes(gaya);
  }
}

/**
 * Terapkan filter. Semantik: di dalam satu kelompok (gaya/paket) berlaku OR,
 * antar kelompok berlaku AND — sesuai docs/12 §2.2 "bisa digabung".
 */
export function filterThemes(themes: CatalogTheme[], filters: CatalogFilters): CatalogTheme[] {
  return themes.filter((theme) => {
    if (filters.gaya.length > 0 && !filters.gaya.some((gaya) => themeMatchesGaya(theme, gaya))) {
      return false;
    }
    if (
      filters.warna.length > 0 &&
      !filters.warna.some((warna) => themeMatchesWarna(theme, warna))
    ) {
      return false;
    }
    if (filters.paket.length > 0 && !filters.paket.includes(theme.tier)) return false;
    return themeMatchesQuery(theme, filters.q);
  });
}

/** Saran saat hasil kosong: chip populer yang belum dipakai + saran hapus filter. */
export function emptyStateSuggestions(
  filters: CatalogFilters,
  themes: CatalogTheme[],
): { clearAll: boolean; chips: GayaChip[] } {
  const used = new Set([...filters.gaya, ...filters.warna, ...filters.paket]);
  const candidates = [...GAYA_CHIPS.filter((chip) => !chip.clear), ...PAKET_CHIPS]
    .filter((chip) => !used.has(chip.id))
    .filter((chip) =>
      themes.some((theme) => themeMatchesGaya(theme, chip.id) || theme.tier === chip.id),
    );
  return {
    clearAll: isFilterActive(filters),
    chips: candidates.slice(0, 4),
  };
}

/** Jumlah tema per chip (untuk label "12" di chip, dihitung dari data nyata). */
export function chipCounts(themes: CatalogTheme[]): Record<string, number> {
  const counts: Record<string, number> = { semua: themes.length };
  for (const chip of [...GAYA_CHIPS.filter((item) => !item.clear), ...PAKET_CHIPS]) {
    counts[chip.id] = themes.filter(
      (theme) => themeMatchesGaya(theme, chip.id) || theme.tier === chip.id,
    ).length;
  }
  for (const chip of COLOR_CHIPS) {
    counts[chip.id] = themes.filter((theme) => themeMatchesWarna(theme, chip.id)).length;
  }
  return counts;
}

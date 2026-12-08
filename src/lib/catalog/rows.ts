import type { CatalogRowConfig, CatalogTheme } from '@/lib/catalog/types';
import { themeMatchesGaya } from '@/lib/catalog/query';

/**
 * Penyusun baris katalog (docs/12 §2.3–2.5). Semua angka dari data nyata:
 * Top 10 = `usageCount30d` (fallback urutan manual bila belum ada pemakaian),
 * Baru rilis = `releasedAt` ≤ 30 hari. Baris kosong tidak dirender.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export interface RowBuildOptions {
  now?: Date;
  /** Batas "Baru rilis" (docs/12 §2.4: 30 hari). */
  freshDays?: number;
  limit?: number;
}

export function topThemes(themes: CatalogTheme[], limit = 10): CatalogTheme[] {
  const used = themes.filter((theme) => theme.usageCount30d > 0);
  const ranked =
    used.length > 0
      ? [...used].sort((a, b) => b.usageCount30d - a.usageCount30d || a.sortOrder - b.sortOrder)
      : // Belum ada pemakaian tercatat → urutan manual redaksi (bukan angka karangan).
        [...themes].sort((a, b) => a.sortOrder - b.sortOrder);
  return ranked.slice(0, limit);
}

export function newReleaseThemes(
  themes: CatalogTheme[],
  { now = new Date(), freshDays = 30, limit = 10 }: RowBuildOptions = {},
): CatalogTheme[] {
  const threshold = now.getTime() - freshDays * DAY_MS;
  return themes
    .filter((theme) => {
      if (!theme.releasedAt) return false;
      const time = Date.parse(theme.releasedAt);
      return Number.isFinite(time) && time >= threshold && time <= now.getTime();
    })
    .sort((a, b) => Date.parse(b.releasedAt ?? '') - Date.parse(a.releasedAt ?? ''))
    .slice(0, limit);
}

/** Definisi baris kategori (judul mengikuti docs/12 §2.5, copy orisinal). */
const CATEGORY_ROWS: Array<{ id: string; title: string; gaya: string }> = [
  { id: 'adat', title: 'Adat & tradisional', gaya: 'adat' },
  { id: 'minimalis', title: 'Minimalis', gaya: 'minimalis' },
  { id: 'floral', title: 'Floral & bunga', gaya: 'floral' },
  { id: 'elegan', title: 'Elegan', gaya: 'elegan' },
  { id: 'islami', title: 'Islami', gaya: 'islami' },
  { id: 'vintage', title: 'Vintage', gaya: 'vintage' },
  { id: 'dark', title: 'Dark & moody', gaya: 'dark' },
  { id: 'animasi-3d', title: 'Animasi & game', gaya: 'animasi-3d' },
];

export function buildCatalogRows(
  themes: CatalogTheme[],
  options: RowBuildOptions = {},
): CatalogRowConfig[] {
  const rows: CatalogRowConfig[] = [];
  const limit = options.limit ?? 10;

  const top = topThemes(themes, limit);
  if (top.length > 0) rows.push({ id: 'top', title: 'Top 10', filter: {}, themes: top });

  const fresh = newReleaseThemes(themes, { ...options, limit });
  if (fresh.length > 0) {
    rows.push({ id: 'baru', title: 'Baru rilis', filter: {}, themes: fresh });
  }

  for (const category of CATEGORY_ROWS) {
    const matches = themes.filter((theme) => themeMatchesGaya(theme, category.gaya));
    if (matches.length === 0) continue;
    rows.push({
      id: `kategori-${category.id}`,
      title: category.title,
      filter: { gaya: [category.gaya] },
      themes: matches.sort((a, b) => a.sortOrder - b.sortOrder).slice(0, limit),
    });
  }

  const luxury = themes
    .filter((theme) => theme.tier === 'luxury')
    .sort((a, b) => a.sortOrder - b.sortOrder);
  if (luxury.length > 0) {
    rows.push({
      id: 'luxury',
      title: 'Desain Luxury',
      variant: 'luxury',
      filter: { paket: ['luxury'] },
      themes: luxury.slice(0, limit),
    });
  }

  return rows;
}

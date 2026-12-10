import type { CatalogTheme } from '@/lib/catalog/types';
import type { PlanRecord } from '@/types/dto';
import { THEME_MANIFESTS } from '@/themes/_core/registry';
import { LAYOUT_CATALOG } from '@/themes/_core/layouts';

/**
 * Angka bukti sosial beranda (docs/14 §2.2) — SEMUA dihitung dari data nyata:
 * manifest tema yang benar-benar terdaftar, jumlah preset tata letak, dan
 * (bila ada) pemakaian undangan dari `usage_count_30d`. Tidak ada angka
 * karangan: bila sebuah angka belum bisa dihitung, `null`.
 */
export interface MarketingStats {
  themes: number;
  families: number;
  templates: number;
  layoutPresets: number;
  /** Jumlah undangan dibuat 30 hari terakhir (null bila data belum ada). */
  invitationsLast30d: number | null;
  /** Jumlah paket aktif yang dijual (dari tabel plans). */
  plans: number;
  /** Harga terendah yang aktif (null bila belum ada paket). */
  cheapestPrice: number | null;
}

/** Ambang minimal sebelum angka pemakaian layak ditampilkan. */
export const USAGE_DISPLAY_MIN = 100;

export function computeMarketingStats(themes: CatalogTheme[], plans: PlanRecord[]): MarketingStats {
  const manifests = Object.values(THEME_MANIFESTS);
  const families = new Set(manifests.map((manifest) => manifest.family));
  const templates = manifests.reduce(
    (total, manifest) => total + Math.max(1, manifest.colorways?.length ?? 1),
    0,
  );
  const layoutPresets = Object.values(LAYOUT_CATALOG).reduce(
    (total, presets) => total + (presets?.length ?? 0),
    0,
  );
  const usage = themes.reduce((total, theme) => total + Math.max(0, theme.usageCount30d), 0);
  const activePlans = plans.filter((plan) => plan.isActive);
  const prices = activePlans.map((plan) => plan.price).filter((price) => price > 0);

  return {
    themes: themes.length > 0 ? themes.length : manifests.length,
    families: families.size,
    templates,
    layoutPresets,
    invitationsLast30d: usage >= USAGE_DISPLAY_MIN ? usage : null,
    plans: activePlans.length,
    cheapestPrice: prices.length > 0 ? Math.min(...prices) : null,
  };
}

export interface StatItem {
  id: string;
  value: string;
  label: string;
}

/**
 * Kalimat pendamping angka bukti sosial.
 *
 * Selama pemakaian nyata belum mencapai ambang (`USAGE_DISPLAY_MIN`), yang
 * ditampilkan adalah **jumlah tema siap pakai** — fakta katalog, bukan angka
 * karangan pengganti jumlah undangan.
 */
export function statCaption(stats: MarketingStats): string {
  if (stats.invitationsLast30d !== null) {
    return 'Dihitung langsung dari katalog dan pemakaian nyata 30 hari terakhir.';
  }
  return `${stats.themes} tema siap pakai. Angka pemakaian undangan baru ditampilkan setelah lebih dari ${USAGE_DISPLAY_MIN} undangan dibuat.`;
}

/**
 * Daftar angka yang aman ditampilkan. Angka pemakaian hanya muncul saat
 * melewati ambang; tidak ada nilai pengganti palsu.
 */
export function statItems(stats: MarketingStats): StatItem[] {
  const items: StatItem[] = [
    { id: 'themes', value: `${stats.families}`, label: 'keluarga tema' },
    { id: 'templates', value: `${stats.templates}`, label: 'template siap pakai' },
    { id: 'presets', value: `${stats.layoutPresets}`, label: 'preset tata letak' },
  ];
  if (stats.invitationsLast30d !== null) {
    items.push({
      id: 'invitations',
      value: `${stats.invitationsLast30d}`,
      label: 'undangan dibuat 30 hari terakhir',
    });
  }
  return items;
}

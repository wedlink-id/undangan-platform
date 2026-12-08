import { THEME_MANIFESTS } from '@/themes/_core/registry';
import type { CatalogTheme, CatalogVariant } from '@/lib/catalog/types';
import type { ThemeRecord } from '@/types/dto';

/**
 * Gabungkan manifest tema (desain, varian, mockup) dengan data pemakaian dari
 * repositori (usage 30 hari, tanggal rilis, urutan, publish). Hanya tema yang
 * sudah terbit yang masuk katalog — angka selalu dari data nyata.
 */
export function buildCatalogThemes(
  records: ThemeRecord[],
  manifests = THEME_MANIFESTS,
): CatalogTheme[] {
  return records
    .filter((record) => record.isPublished)
    .flatMap((record) => {
      const manifest = manifests[record.slug];
      if (!manifest) return [];
      const variants: CatalogVariant[] = (manifest.colorways ?? []).map((colorway) => ({
        id: colorway.id,
        name: colorway.name,
        swatches: colorway.swatches,
        image:
          manifest.mockups?.find((mockup) => mockup.colorwayId === colorway.id)?.images[0] ??
          manifest.previewImage,
      }));
      return [
        {
          slug: manifest.slug,
          name: manifest.name,
          description: manifest.description,
          category: manifest.category,
          tier: manifest.tier,
          badges: manifest.badges ?? [],
          palette: manifest.palette,
          tags: manifest.tags ?? [],
          flexible: manifest.flexible ?? false,
          releasedAt: manifest.releasedAt ?? record.releasedAt ?? null,
          usageCount30d: record.usageCount30d ?? 0,
          sortOrder: record.sortOrder,
          previewImage: manifest.previewImage,
          variants,
          opening: manifest.opening,
          supports: manifest.supports,
        },
      ];
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Bukti sosial katalog — HANYA dari data nyata (docs/12 §2.9). Selama jumlah
 * undangan aktif di bawah ambang wajar, fungsi mengembalikan `null` supaya UI
 * tidak menampilkan angka palsu.
 */
export const SOCIAL_PROOF_MIN = 25;

export function socialProofFrom(stats: {
  activeInvitations: number;
  guestCount: number;
}): { invitations: number; guests: number } | null {
  if (stats.activeInvitations < SOCIAL_PROOF_MIN) return null;
  return { invitations: stats.activeInvitations, guests: stats.guestCount };
}

import { NextResponse } from 'next/server';
import { THEME_MANIFESTS } from '@/themes/_core/registry';
import { colorwaySwatches } from '@/themes/_core/tokens';
import { presetsFor } from '@/themes/_core/layouts';
import type { SectionKey } from '@/types/section-data';

/**
 * Data manifest publik yang ringan — dipakai skrip `pnpm themes:mockups`
 * dan (nanti) katalog. Tidak pernah mengekspor aset privat/rahasia.
 */
export function GET(): Response {
  const themes = Object.values(THEME_MANIFESTS).map((manifest) => ({
    slug: manifest.slug,
    name: manifest.name,
    family: manifest.family,
    opening: manifest.opening,
    flexible: manifest.flexible ?? false,
    colorways: (manifest.colorways ?? []).map((colorway) => ({
      id: colorway.id,
      name: colorway.name,
      swatches: colorwaySwatches(colorway),
    })),
    layouts: Object.fromEntries(
      Object.keys(manifest.layouts ?? {}).map((section) => [
        section,
        presetsFor(manifest, section as SectionKey).map((preset) => preset.id),
      ]),
    ),
  }));

  return NextResponse.json({ themes }, { headers: { 'cache-control': 'public, max-age=300' } });
}

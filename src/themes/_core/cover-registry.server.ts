import type { ComponentType } from 'react';
import type { SectionProps } from '@/themes/_core/contract';
import { normalizeThemeSlug } from '@/themes/_core/registry';
import { Cover as BaliOrnamentCover } from '@/themes/bali-ornament/sections';
import { Cover as BeachSunsetCover } from '@/themes/beach-sunset/sections';
import { Cover as DarkMoodyCover } from '@/themes/dark-moody/sections';
import { Cover as IslamiGeometricCover } from '@/themes/islami-geometric/sections';
import { Cover as JavaneseBatikCover } from '@/themes/javanese-batik/sections';
import { Cover as KoreanPolaroidCover } from '@/themes/korean-polaroid/sections';
import { Cover as MinimalMonoCover } from '@/themes/minimal-mono/sections';
import { Cover as RoseGardenCover } from '@/themes/rose-garden/sections';
import { Cover as RoyalGoldCover } from '@/themes/royal-gold/sections';
import { Cover as RusticWoodCover } from '@/themes/rustic-wood/sections';
import { Cover as StarryNightCover } from '@/themes/starry-night/sections';
import { Cover as VintageLetterCover } from '@/themes/vintage-letter/sections';

/**
 * Registry cover untuk render server (LCP).
 *
 * HANYA boleh diimpor dari Server Component. Tujuannya: HTML awal undangan
 * sudah berisi cover (nama mempelai, tanggal, sapaan tamu, ornamen), sehingga
 * LCP tidak menunggu chunk tema dimuat di klien. Yang dikirim ke browser tetap
 * hanya chunk tema yang dipakai (client reference), bukan seluruh registry.
 * Body undangan tetap dimuat lazy lewat `loadTheme` (docs/06 §5).
 */
const COVERS: Record<string, ComponentType<SectionProps<'cover'>>> = {
  'bali-ornament': BaliOrnamentCover,
  'beach-sunset': BeachSunsetCover,
  'dark-moody': DarkMoodyCover,
  'islami-geometric': IslamiGeometricCover,
  'javanese-batik': JavaneseBatikCover,
  'korean-polaroid': KoreanPolaroidCover,
  'minimal-mono': MinimalMonoCover,
  'rose-garden': RoseGardenCover,
  'royal-gold': RoyalGoldCover,
  'rustic-wood': RusticWoodCover,
  'starry-night': StarryNightCover,
  'vintage-letter': VintageLetterCover,
};

/** Cover tema aktif; slug tak dikenal jatuh ke minimal-mono (sama seperti renderer). */
export function getCoverComponent(
  slug: string | null | undefined,
): ComponentType<SectionProps<'cover'>> {
  return COVERS[normalizeThemeSlug(slug)] ?? MinimalMonoCover;
}

import type { SectionKey } from '@/types/section-data';
import { DEFAULT_SECTION_ORDER, SECTION_KEYS } from '@/types/section-data';
import type { SectionComponent, ThemeSections } from '@/themes/_core/contract';

export interface ResolvedSection {
  key: SectionKey;
  source: 'theme' | 'shared';
  Component: SectionComponent<SectionKey>;
}

/** Hanya key section yang dikenal (proteksi data lama/asing). */
export function sanitizeSectionOrder(
  order: ReadonlyArray<string> | null | undefined,
): SectionKey[] {
  const valid = new Set<string>(SECTION_KEYS);
  const result: SectionKey[] = [];
  for (const key of order ?? []) {
    if (valid.has(key) && !result.includes(key as SectionKey)) {
      result.push(key as SectionKey);
    }
  }
  return result.length > 0 ? result : [...DEFAULT_SECTION_ORDER];
}

export function isSectionVisible(
  key: SectionKey,
  visible: Record<string, boolean> | null | undefined,
): boolean {
  return visible?.[key] !== false;
}

/**
 * Urutan render final: section_order → buang yang disembunyikan → pilih komponen
 * tema bila ada, kalau tidak fallback ke `_shared`. `cover` selalu ditangani
 * terpisah oleh ThemeRenderer (lihat `bodySections`).
 */
export function resolveSections(params: {
  order: ReadonlyArray<string> | null | undefined;
  visible: Record<string, boolean> | null | undefined;
  themeSections: ThemeSections;
  sharedSections: ThemeSections;
}): ResolvedSection[] {
  const { order, visible, themeSections, sharedSections } = params;

  return sanitizeSectionOrder(order)
    .filter((key) => isSectionVisible(key, visible))
    .flatMap<ResolvedSection>((key) => {
      const themed = themeSections[key];
      const shared = sharedSections[key];
      if (themed) {
        return [
          {
            key,
            source: 'theme',
            Component: themed as SectionComponent<SectionKey>,
          },
        ];
      }
      if (shared) {
        return [
          {
            key,
            source: 'shared',
            Component: shared as SectionComponent<SectionKey>,
          },
        ];
      }
      return [];
    });
}

export function bodySections(sections: ResolvedSection[]): ResolvedSection[] {
  return sections.filter((section) => section.key !== 'cover');
}

export function coverSection(sections: ResolvedSection[]): ResolvedSection | undefined {
  return sections.find((section) => section.key === 'cover');
}

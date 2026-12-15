import type { ContentOverride, InvitationContent } from '@/types/section-data';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeDeep(base: unknown, override: unknown): unknown {
  if (override === undefined || override === null) return base;
  if (Array.isArray(override)) return [...override];
  if (isPlainObject(base) && isPlainObject(override)) {
    const result: Record<string, unknown> = { ...base };
    for (const [key, value] of Object.entries(override)) {
      result[key] = mergeDeep(base[key], value);
    }
    return result;
  }
  return override;
}

/**
 * Terapkan override per kelompok tamu ke konten utama.
 * Aturan: objek di-merge (partial), array menggantikan seluruhnya.
 * Tidak pernah memutasi input — tema selalu menerima objek baru.
 */
export function applyContentOverride(
  content: InvitationContent,
  override: ContentOverride | null | undefined,
): InvitationContent {
  if (!override || Object.keys(override).length === 0) return content;
  // `lang` dan `sectionVisible` adalah meta tampilan, bukan isi section, jadi
  // tidak ikut di-merge ke konten tema (dipakai terpisah oleh public-view).
  const { lang: _lang, sectionVisible: _sectionVisible, ...contentOnly } = override;
  if (Object.keys(contentOnly).length === 0) return content;
  return mergeDeep(content, contentOnly) as InvitationContent;
}

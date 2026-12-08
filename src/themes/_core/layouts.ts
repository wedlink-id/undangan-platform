import type { SectionKey } from '@/types/section-data';
import type { SectionLayoutMap, ThemeManifest } from '@/themes/_core/contract';

/**
 * Katalog preset tata letak (docs/19 §A tabel "Preset tata letak lintas keluarga").
 * Manifest keluarga memilih subset id yang benar-benar diimplementasikan section
 * temanya; pilihan pemilik disimpan di `invitations.design.layouts`.
 *
 * Semua fungsi di sini murni dan defensif: data lama/asing dibuang, bukan error.
 */

export interface LayoutPreset {
  id: string;
  label: string;
  hint?: string;
}

export const SECTION_LABEL: Partial<Record<SectionKey, string>> = {
  cover: 'Cover',
  hero: 'Hero',
  quote: 'Kutipan',
  couple: 'Mempelai',
  countdown: 'Hitung mundur',
  events: 'Detail acara',
  location: 'Lokasi',
  story: 'Cerita',
  gallery: 'Galeri',
  video: 'Video',
  livestream: 'Live',
  rsvp: 'RSVP',
  wishes: 'Ucapan',
  gift: 'Amplop digital',
  dresscode: 'Dresscode',
  closing: 'Penutup',
};

export const LAYOUT_CATALOG: Partial<Record<SectionKey, LayoutPreset[]>> = {
  hero: [
    { id: 'hero-full', label: 'Foto penuh', hint: 'Foto menutup layar, nama menimpanya.' },
    { id: 'hero-framed', label: 'Terbingkai arch', hint: 'Foto dalam bingkai lengkung.' },
    { id: 'hero-split', label: 'Split teks | foto', hint: 'Teks di atas, foto di bawah.' },
    {
      id: 'hero-arch',
      label: 'Gapura lengkung',
      hint: 'Foto di dalam gapura bertepi ganda, nama di bawahnya.',
    },
  ],
  couple: [
    { id: 'couple-side', label: 'Berdampingan', hint: 'Dua kolom kiri–kanan.' },
    {
      id: 'couple-stacked',
      label: 'Bertumpuk selang-seling',
      hint: 'Mempelai bergantian kiri–kanan.',
    },
    {
      id: 'couple-carousel',
      label: 'Kartu geser',
      hint: 'Satu kartu per mempelai, geser horizontal.',
    },
  ],
  events: [
    { id: 'events-cards', label: 'Kartu bertumpuk', hint: 'Satu kartu per acara.' },
    { id: 'events-timeline', label: 'Garis waktu', hint: 'Garis vertikal dengan titik acara.' },
    {
      id: 'events-numbered',
      label: 'Daftar bernomor',
      hint: 'Nomor besar di tepi, rincian acara di kanan.',
    },
  ],
  gallery: [
    { id: 'gallery-grid', label: 'Grid 2 kolom', hint: 'Rapi dan cepat dimuat.' },
    { id: 'gallery-masonry', label: 'Masonry', hint: 'Tinggi foto bervariasi.' },
    { id: 'gallery-carousel', label: 'Carousel', hint: 'Geser horizontal, satu per satu.' },
    {
      id: 'gallery-filmstrip',
      label: 'Strip film',
      hint: 'Satu baris bergaya rol film, geser horizontal.',
    },
  ],
};

function titleFromId(id: string): string {
  return id
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/** Preset yang didukung manifest untuk satu section (label dari katalog). */
export function presetsFor(manifest: ThemeManifest, section: SectionKey): LayoutPreset[] {
  const ids = manifest.layouts?.[section];
  if (!ids || ids.length === 0) return [];
  const catalog = new Map((LAYOUT_CATALOG[section] ?? []).map((preset) => [preset.id, preset]));
  return ids.map((id) => catalog.get(id) ?? { id, label: titleFromId(id) });
}

export function defaultLayout(manifest: ThemeManifest, section: SectionKey): string | undefined {
  const ids = manifest.layouts?.[section];
  return ids && ids.length > 0 ? ids[0] : undefined;
}

function isSupported(manifest: ThemeManifest, section: SectionKey, id: unknown): id is string {
  return typeof id === 'string' && (manifest.layouts?.[section] ?? []).includes(id);
}

/** Buang id preset yang tidak dikenal/tidak didukung manifest. */
export function sanitizeLayouts(manifest: ThemeManifest, input: unknown): SectionLayoutMap {
  if (!input || typeof input !== 'object') return {};
  const result: SectionLayoutMap = {};
  for (const [section, id] of Object.entries(input as Record<string, unknown>)) {
    const key = section as SectionKey;
    if (isSupported(manifest, key, id)) result[key] = id;
  }
  return result;
}

/** Pilihan aktif tiap section = pilihan pemilik (bila valid) atau default manifest. */
export function resolveSectionLayouts(manifest: ThemeManifest, input: unknown): SectionLayoutMap {
  const chosen = sanitizeLayouts(manifest, input);
  const resolved: SectionLayoutMap = {};
  for (const section of Object.keys(manifest.layouts ?? {}) as SectionKey[]) {
    const id = chosen[section] ?? defaultLayout(manifest, section);
    if (id) resolved[section] = id;
  }
  return resolved;
}

export function layoutFor(
  manifest: ThemeManifest,
  input: unknown,
  section: SectionKey,
): string | undefined {
  return resolveSectionLayouts(manifest, input)[section];
}

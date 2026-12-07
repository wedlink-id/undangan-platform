import type { SectionKey } from '@/types/section-data';
import { DEFAULT_SECTION_ORDER, SECTION_KEYS } from '@/types/section-data';
import { sanitizeSectionOrder } from '@/themes/_core/sections';

/** Label & deskripsi section untuk editor urutan (docs/05). */
export const SECTION_LABEL: Record<SectionKey, { title: string; hint: string }> = {
  cover: { title: 'Cover / Pembuka', hint: 'Label, latar, nama tamu' },
  hero: { title: 'Hero', hint: 'Foto besar & tagline' },
  quote: { title: 'Kutipan / Ayat', hint: 'Ayat suci atau quote' },
  couple: { title: 'Mempelai', hint: 'Kedua mempelai & orang tua' },
  countdown: { title: 'Hitung Mundur', hint: 'Menuju hari acara' },
  events: { title: 'Acara', hint: 'Akad, resepsi, dll.' },
  location: { title: 'Lokasi', hint: 'Peta & petunjuk arah' },
  story: { title: 'Love Story', hint: 'Premium+' },
  gallery: { title: 'Galeri', hint: 'Foto pasangan' },
  video: { title: 'Video', hint: 'Luxury' },
  livestream: { title: 'Live Streaming', hint: 'Eksklusif+' },
  rsvp: { title: 'RSVP', hint: 'Konfirmasi kehadiran' },
  wishes: { title: 'Ucapan & Doa', hint: 'Buku tamu digital' },
  gift: { title: 'Amplop Digital', hint: 'Premium+' },
  dresscode: { title: 'Dress Code', hint: 'Palet & protokol' },
  closing: { title: 'Penutup', hint: 'Terima kasih & tanda tangan' },
};

export const ALL_SECTION_KEYS: SectionKey[] = [...SECTION_KEYS];

/** Urutan lengkap & valid, diawali dari urutan yang dikirim. */
export function completeSectionOrder(order: ReadonlyArray<string>): SectionKey[] {
  const sanitized = sanitizeSectionOrder(order);
  for (const key of DEFAULT_SECTION_ORDER) {
    if (!sanitized.includes(key)) sanitized.push(key);
  }
  return sanitized;
}

/** Pindahkan satu section (dipakai dnd-kit setelah drag selesai). */
export function moveSection(
  order: ReadonlyArray<string>,
  activeKey: string,
  overKey: string,
): SectionKey[] {
  const list = completeSectionOrder(order);
  const from = list.indexOf(activeKey as SectionKey);
  const to = list.indexOf(overKey as SectionKey);
  if (from < 0 || to < 0 || from === to) return list;
  const next = [...list];
  const [moved] = next.splice(from, 1);
  if (!moved) return list;
  next.splice(to, 0, moved);
  return next;
}

/** Nilai visibilitas efektif (default tampil bila tidak di-set). */
export function isVisible(visible: Record<string, boolean>, key: SectionKey): boolean {
  return visible[key] !== false;
}

export function toggleVisibility(
  visible: Record<string, boolean>,
  key: SectionKey,
): Record<string, boolean> {
  return { ...visible, [key]: !isVisible(visible, key) };
}

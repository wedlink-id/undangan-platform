import type { z } from 'zod';
import type { contentSchema } from '@/lib/zod-schemas/content';

/** Konten undangan lengkap (hasil parse schema). */
export type InvitationContent = z.infer<typeof contentSchema>;

/**
 * Partial rekursif: objek boleh sebagian, ARRAY diganti utuh.
 * Dipakai untuk `content_override` per kelompok tamu (Q7).
 */
export type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

/** Override konten per kelompok tamu. */
/** Meta override yang bukan bagian dari isi undangan (Fase 16). */
export interface GuestOverrideMeta {
  /** Bahasa tampilan khusus kelompok ini (fallback: bahasa undangan). */
  lang?: 'id' | 'en';
  /** Section yang disembunyikan/ditampilkan khusus kelompok ini. */
  sectionVisible?: Record<string, boolean>;
}

export type ContentOverride = DeepPartial<InvitationContent> & GuestOverrideMeta;

/** Kunci section undangan (docs/04 §2). */
export type SectionKey =
  | 'cover'
  | 'hero'
  | 'quote'
  | 'couple'
  | 'countdown'
  | 'events'
  | 'location'
  | 'story'
  | 'gallery'
  | 'video'
  | 'livestream'
  | 'rsvp'
  | 'wishes'
  | 'gift'
  | 'dresscode'
  | 'closing';

export const SECTION_KEYS: readonly SectionKey[] = [
  'cover',
  'hero',
  'quote',
  'couple',
  'countdown',
  'events',
  'location',
  'story',
  'gallery',
  'video',
  'livestream',
  'rsvp',
  'wishes',
  'gift',
  'dresscode',
  'closing',
] as const;

/** Urutan default section (docs/05). */
export const DEFAULT_SECTION_ORDER: readonly SectionKey[] = SECTION_KEYS;

/**
 * Peta data per section — SATU sumber tipe untuk kontrak tema.
 * `SectionProps<K>['data']` = `SectionDataMap[K]`, tanpa `any`.
 */
export interface SectionDataMap {
  cover: InvitationContent['cover'];
  hero: InvitationContent['hero'];
  quote: InvitationContent['quote'];
  couple: InvitationContent['couple'];
  countdown: InvitationContent['countdown'];
  events: InvitationContent['events'];
  location: InvitationContent['location'];
  story: InvitationContent['story'];
  gallery: InvitationContent['gallery'];
  video: InvitationContent['video'];
  livestream: InvitationContent['livestream'];
  rsvp: InvitationContent['rsvp'];
  wishes: InvitationContent['wishes'];
  gift: InvitationContent['gift'];
  dresscode: InvitationContent['dresscode'];
  closing: InvitationContent['closing'];
}

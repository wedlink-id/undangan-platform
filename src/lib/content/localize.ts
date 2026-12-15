import type { Lang } from '@/types/dto';
import type { InvitationContent } from '@/types/section-data';

/**
 * Konten bilingual (docs/08 §11, Fase 17).
 *
 * Konten mempelai tidak diterjemahkan otomatis ke semua bahasa. Setiap field
 * teks punya versi Inggris opsional (`nameEn`, `textEn`, …). Aturan render:
 * - bahasa undangan `id` → selalu pakai field Indonesia,
 * - bahasa undangan `en` → pakai field Inggris **bila terisi**, jika kosong
 *   fallback ke field Indonesia (tidak pernah tampil kosong).
 */

function pick(primary: string | undefined, en: string | undefined, lang: Lang): string {
  if (lang === 'en' && en && en.trim() !== '') return en;
  return primary ?? '';
}

export function localizeContent(content: InvitationContent, lang: Lang): InvitationContent {
  if (lang !== 'en') return content;

  return {
    ...content,
    quote: {
      ...content.quote,
      text: pick(content.quote.text, content.quote.textEn, lang),
      source: pick(content.quote.source, content.quote.sourceEn, lang),
    },
    couple: {
      ...content.couple,
      groom: {
        ...content.couple.groom,
        name: pick(content.couple.groom.name, content.couple.groom.nameEn, lang),
        full: pick(content.couple.groom.full, content.couple.groom.fullEn, lang),
      },
      bride: {
        ...content.couple.bride,
        name: pick(content.couple.bride.name, content.couple.bride.nameEn, lang),
        full: pick(content.couple.bride.full, content.couple.bride.fullEn, lang),
      },
    },
    events: content.events.map((event) => ({
      ...event,
      title: pick(event.title, event.titleEn, lang),
      venue: pick(event.venue, event.venueEn, lang),
      address: pick(event.address, event.addressEn, lang),
    })),
    story: content.story.map((item) => ({
      ...item,
      title: pick(item.title, item.titleEn, lang),
      text: pick(item.text, item.textEn, lang),
    })),
    closing: {
      ...content.closing,
      text: pick(content.closing.text, content.closing.textEn, lang),
    },
  };
}

/** Apakah undangan punya isi Inggris yang bisa ditampilkan. */
export function hasEnglishContent(content: InvitationContent): boolean {
  const filled = (value: string | undefined): boolean => Boolean(value && value.trim() !== '');
  return (
    filled(content.quote.textEn) ||
    filled(content.quote.sourceEn) ||
    filled(content.couple.groom.nameEn) ||
    filled(content.couple.groom.fullEn) ||
    filled(content.couple.bride.nameEn) ||
    filled(content.couple.bride.fullEn) ||
    content.events.some((event) => filled(event.titleEn) || filled(event.venueEn)) ||
    content.story.some((item) => filled(item.titleEn) || filled(item.textEn)) ||
    filled(content.closing.textEn)
  );
}

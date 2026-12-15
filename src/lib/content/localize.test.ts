import { describe, expect, it } from 'vitest';
import { hasEnglishContent, localizeContent } from '@/lib/content/localize';
import { contentSchema } from '@/lib/zod-schemas/content';
import { sanitizeContentForPlan } from '@/lib/plans/gating';

function content() {
  return contentSchema.parse({
    quote: { text: 'Kutipan Indonesia', source: 'Sumber', textEn: 'English quote' },
    couple: {
      groom: { name: 'Bima', nameEn: 'Bima (EN)' },
      bride: { name: 'Laras', nameEn: '' },
    },
    events: [{ key: 'akad', title: 'Akad Nikah', titleEn: 'The Vows', venue: 'Masjid' }],
    story: [{ date: '2020', title: 'Pertemuan', titleEn: 'How we met', text: 'Cerita' }],
    closing: { text: 'Terima kasih', textEn: 'Thank you' },
  });
}

describe('konten bilingual (Fase 17)', () => {
  it('bahasa ID selalu memakai field Indonesia', () => {
    const localized = localizeContent(content(), 'id');
    expect(localized.quote.text).toBe('Kutipan Indonesia');
    expect(localized.couple.groom.name).toBe('Bima');
    expect(localized.events[0]?.title).toBe('Akad Nikah');
  });

  it('bahasa EN memakai field Inggris bila terisi', () => {
    const localized = localizeContent(content(), 'en');
    expect(localized.quote.text).toBe('English quote');
    expect(localized.couple.groom.name).toBe('Bima (EN)');
    expect(localized.events[0]?.title).toBe('The Vows');
    expect(localized.story[0]?.title).toBe('How we met');
    expect(localized.closing.text).toBe('Thank you');
  });

  it('field EN kosong jatuh ke versi Indonesia (tidak pernah kosong)', () => {
    const localized = localizeContent(content(), 'en');
    expect(localized.couple.bride.name).toBe('Laras');
    // venue belum diisi versi Inggris → tetap Indonesia.
    expect(localized.events[0]?.venue).toBe('Masjid');
    // sumber kutipan tidak punya EN → tetap Indonesia.
    expect(localized.quote.source).toBe('Sumber');
  });

  it('mendeteksi ada/tidaknya isi Inggris', () => {
    expect(hasEnglishContent(content())).toBe(true);
    const plain = contentSchema.parse({});
    expect(hasEnglishContent(plain)).toBe(false);
  });

  it('gating server membuang field EN untuk paket tanpa bilingual', () => {
    const { content: stripped } = sanitizeContentForPlan(content(), {
      gift: true,
      story: true,
      bilingual: false,
    });
    expect(stripped.quote.textEn).toBe('');
    expect(stripped.couple.groom.nameEn).toBe('');
    expect(stripped.events[0]?.titleEn).toBe('');
    expect(stripped.story[0]?.titleEn).toBe('');
    expect(stripped.closing.textEn).toBe('');
    // Isi Indonesia tidak tersentuh.
    expect(stripped.quote.text).toBe('Kutipan Indonesia');
  });

  it('paket bilingual menyimpan field EN apa adanya', () => {
    const { content: kept } = sanitizeContentForPlan(content(), {
      gift: true,
      story: true,
      bilingual: true,
    });
    expect(kept.quote.textEn).toBe('English quote');
    expect(kept.events[0]?.titleEn).toBe('The Vows');
  });
});

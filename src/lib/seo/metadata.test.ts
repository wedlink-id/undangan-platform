import { describe, expect, it } from 'vitest';
import { buildInvitationMetadata } from '@/lib/seo/metadata';
import { contentSchema } from '@/lib/zod-schemas/content';
import type { PublicInvitationDTO } from '@/types/dto';

function invitation(lang: 'id' | 'en'): PublicInvitationDTO {
  return {
    slug: 'laras-bima',
    themeSlug: 'minimal-mono',
    plan: 'luxury',
    lang,
    status: 'active',
    content: contentSchema.parse({
      couple: {
        groom: { name: 'Bima', nameEn: 'Bima (EN)' },
        bride: { name: 'Laras' },
      },
      quote: { text: 'Kutipan Indonesia', textEn: 'English quote' },
      events: [{ key: 'akad', title: 'Akad Nikah', titleEn: 'The Vows', venue: 'Masjid' }],
    }),
    design: { colors: {}, fonts: {}, background: '' },
    sectionOrder: [],
    layout: {},
    music: null,
    isIndexable: false,
    isPrivate: false,
    updatedAt: '2026-01-01T00:00:00.000Z',
  } as unknown as PublicInvitationDTO;
}

describe('metadata bilingual (Fase 17)', () => {
  it('undangan ID memakai locale id_ID dan teks Indonesia', () => {
    const meta = buildInvitationMetadata(invitation('id'), {
      slug: 'laras-bima',
      appUrl: 'https://contoh.test',
    });
    expect(meta.openGraph?.locale).toBe('id_ID');
    expect(meta.other).toEqual({ 'content-language': 'id' });
    expect(String(meta.description)).toContain('Kutipan Indonesia');
    expect(meta.openGraph?.alternateLocale).toEqual(['en_US']);
  });

  it('undangan EN memakai locale en_US dan field Inggris', () => {
    const meta = buildInvitationMetadata(invitation('en'), {
      slug: 'laras-bima',
      appUrl: 'https://contoh.test',
    });
    expect(meta.openGraph?.locale).toBe('en_US');
    expect(meta.other).toEqual({ 'content-language': 'en' });
    expect(JSON.stringify(meta.title)).toContain('Bima (EN)');
    expect(String(meta.description)).toContain('English quote');
  });

  it('field EN kosong tidak membuat judul kosong', () => {
    const meta = buildInvitationMetadata(invitation('en'), {
      slug: 'laras-bima',
      appUrl: 'https://contoh.test',
    });
    // Nama wanita tidak punya versi EN → tetap "Laras".
    expect(JSON.stringify(meta.title)).toContain('Laras');
  });
});

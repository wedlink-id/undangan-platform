import { describe, expect, it } from 'vitest';
import {
  PREVIEW_READY,
  buildPreviewMessage,
  isPreviewReadyMessage,
  parsePreviewMessage,
} from '@/lib/preview/message';
import { contentSchema } from '@/lib/zod-schemas/content';
import { MOCK_RAW_CONTENT_A } from '@/lib/repositories/mock/data';

const ORIGIN = 'https://undangan.test';
const content = contentSchema.parse(MOCK_RAW_CONTENT_A);

describe('parsePreviewMessage', () => {
  it('menerima payload valid dari origin yang sama', () => {
    const data = buildPreviewMessage({ content, themeSlug: 'rose-garden' });
    const parsed = parsePreviewMessage(data, ORIGIN, ORIGIN);
    expect(parsed?.themeSlug).toBe('rose-garden');
    expect(parsed?.content.couple.bride.name).toBe(content.couple.bride.name);
  });

  it('mengabaikan pesan dari origin lain', () => {
    const data = buildPreviewMessage({ content });
    expect(parsePreviewMessage(data, 'https://jahat.example', ORIGIN)).toBeNull();
  });

  it('mengabaikan payload yang tidak sesuai skema (Zod)', () => {
    expect(parsePreviewMessage({ type: 'ud:preview', version: 1 }, ORIGIN, ORIGIN)).toBeNull();
    expect(
      parsePreviewMessage({ type: 'ud:preview', version: 1, content: 5 }, ORIGIN, ORIGIN),
    ).toBeNull();
    expect(parsePreviewMessage({ type: 'lain', content }, ORIGIN, ORIGIN)).toBeNull();
    expect(parsePreviewMessage('teks', ORIGIN, ORIGIN)).toBeNull();
    expect(parsePreviewMessage(null, ORIGIN, ORIGIN)).toBeNull();
  });

  it('menolak warna desain yang tidak valid', () => {
    const data = {
      ...buildPreviewMessage({ content }),
      design: { colors: { primary: 'red; background:url(evil)' } },
    };
    expect(parsePreviewMessage(data, ORIGIN, ORIGIN)).toBeNull();
  });

  it('menerima desain hex yang valid', () => {
    const data = {
      ...buildPreviewMessage({ content }),
      design: { colors: { primary: '#e11d48', bg: '#fffcfc' } },
    };
    const parsed = parsePreviewMessage(data, ORIGIN, ORIGIN);
    expect(parsed?.design?.colors?.primary).toBe('#e11d48');
  });

  it('menolak themeSlug dengan karakter aneh', () => {
    const data = { ...buildPreviewMessage({ content }), themeSlug: '../../etc/passwd' };
    expect(parsePreviewMessage(data, ORIGIN, ORIGIN)).toBeNull();
  });

  it('mengenali pesan kesiapan iframe', () => {
    expect(isPreviewReadyMessage({ type: PREVIEW_READY })).toBe(true);
    expect(isPreviewReadyMessage({ type: 'lain' })).toBe(false);
    expect(isPreviewReadyMessage(undefined)).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { applyContentOverride } from '@/lib/content/merge';
import { contentOverrideSchema, contentSchema } from '@/lib/zod-schemas/content';

const base = contentSchema.parse({
  quote: { text: 'Teks asli', source: 'QS. Ar-Rum: 21' },
  events: [
    { key: 'akad', title: 'Akad Nikah' },
    { key: 'resepsi', title: 'Resepsi' },
  ],
  gallery: [{ url: '/a.webp', alt: 'A' }],
});

describe('applyContentOverride', () => {
  it('mengembalikan konten apa adanya bila override kosong', () => {
    expect(applyContentOverride(base, {})).toBe(base);
    expect(applyContentOverride(base, null)).toBe(base);
  });

  it('menggabungkan object partial tanpa menghapus field lain', () => {
    const merged = applyContentOverride(base, { quote: { text: 'Teks khusus VIP' } });
    expect(merged.quote.text).toBe('Teks khusus VIP');
    expect(merged.quote.source).toBe('QS. Ar-Rum: 21');
  });

  it('mengganti array seluruhnya (events khusus kelompok)', () => {
    const override = contentOverrideSchema.parse({
      events: [{ key: 'akad', title: 'Akad Khusus Keluarga' }],
    });
    const merged = applyContentOverride(base, override);
    expect(merged.events).toHaveLength(1);
    expect(merged.events[0]?.title).toBe('Akad Khusus Keluarga');
  });

  it('tidak memutasi konten asli', () => {
    const copy = structuredClone(base);
    applyContentOverride(base, { quote: { text: 'Berubah' }, gallery: [] });
    expect(base).toEqual(copy);
  });
});

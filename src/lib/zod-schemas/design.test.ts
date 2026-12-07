import { describe, expect, it } from 'vitest';
import { designSchema } from '@/lib/zod-schemas/design';

describe('designSchema — backward compatible (Fase 9)', () => {
  it('menerima payload lama tanpa colorwayId/layouts', () => {
    const parsed = designSchema.safeParse({ colors: { primary: '#111111' }, motion: 'low' });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.colorwayId).toBeUndefined();
    expect(parsed.data.layouts).toBeUndefined();
  });

  it('menerima colorwayId & peta tata letak', () => {
    const parsed = designSchema.safeParse({
      colorwayId: 'sage',
      layouts: { hero: 'hero-split', gallery: 'gallery-masonry' },
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.colorwayId).toBe('sage');
    expect(parsed.data.layouts?.hero).toBe('hero-split');
  });

  it('menolak id varian dengan karakter aneh', () => {
    expect(designSchema.safeParse({ colorwayId: 'Sage Ungu!' }).success).toBe(false);
  });

  it('menolak field asing (strict) agar iframe preview tetap aman', () => {
    expect(designSchema.safeParse({ injected: 'x' }).success).toBe(false);
  });
});

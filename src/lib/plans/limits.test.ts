import { describe, expect, it } from 'vitest';
import { checkGalleryLimit, checkGuestLimit, planAllowsFeature } from '@/lib/plans/limits';
import type { PlanRecord } from '@/types/dto';

const basic: PlanRecord = {
  id: 'plan-basic',
  tier: 'basic',
  name: 'Basic',
  price: 50000,
  priceBefore: 75000,
  galleryLimit: 2,
  guestLimit: 50,
  features: { gift: false },
  isActive: true,
  sortOrder: 1,
};

const eksklusif: PlanRecord = {
  ...basic,
  id: 'plan-eksklusif',
  tier: 'eksklusif',
  name: 'Eksklusif',
  guestLimit: null,
  galleryLimit: 20,
  features: { gift: true },
  sortOrder: 3,
};

describe('checkGuestLimit', () => {
  it('mengizinkan selama di bawah batas', () => {
    const result = checkGuestLimit(basic, 10);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.remaining).toBe(39);
  });

  it('menolak ketika melewati batas paket', () => {
    const result = checkGuestLimit(basic, 50);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('guest_limit');
      expect(result.limit).toBe(50);
      expect(result.message).toContain('Basic');
    }
  });

  it('mengizinkan tepat sampai batas', () => {
    expect(checkGuestLimit(basic, 49).ok).toBe(true);
  });

  it('guestLimit 0 berarti tanpa link nama tamu (pesan khusus)', () => {
    const noGuestLink: PlanRecord = { ...basic, guestLimit: 0 };
    const result = checkGuestLimit(noGuestLink, 0);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.limit).toBe(0);
      expect(result.message).toContain('tidak termasuk link nama tamu');
      expect(result.message).toContain('Premium');
    }
  });

  it('null = tanpa batas', () => {
    const result = checkGuestLimit(eksklusif, 5000);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.remaining).toBeNull();
  });
});

describe('checkGalleryLimit', () => {
  it('menolak foto ke-3 pada paket Basic', () => {
    const result = checkGalleryLimit(basic, 2);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('gallery_limit');
  });

  it('mengizinkan unggahan massal jika masih dalam kuota', () => {
    expect(checkGalleryLimit(eksklusif, 18, 2).ok).toBe(true);
    expect(checkGalleryLimit(eksklusif, 19, 2).ok).toBe(false);
  });
});

describe('planAllowsFeature', () => {
  it('membaca gating fitur dari data paket', () => {
    expect(planAllowsFeature(basic, 'gift')).toBe(false);
    expect(planAllowsFeature(eksklusif, 'gift')).toBe(true);
    expect(planAllowsFeature(basic, 'livestream')).toBe(false);
  });
});

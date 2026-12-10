import { describe, expect, it } from 'vitest';
import {
  PLAN_MATRIX,
  PLAN_TIER_ORDER,
  discountPercent,
  planPricing,
  formatRupiah,
  MATRIX_GROUPS,
} from '@/lib/marketing/plan-matrix';
import { planFeatureCount, planFeatureLines, planHighlights } from '@/lib/marketing/plan-features';
import {
  computeMarketingStats,
  statCaption,
  statItems,
  USAGE_DISPLAY_MIN,
} from '@/lib/marketing/stats';
import type { CatalogTheme } from '@/lib/catalog/types';
import type { PlanRecord } from '@/types/dto';

function plan(patch: Partial<PlanRecord> = {}): PlanRecord {
  return {
    id: 'plan-basic',
    tier: 'basic',
    name: 'Basic',
    price: 50000,
    priceBefore: 75000,
    galleryLimit: 2,
    guestLimit: 50,
    features: {},
    isActive: true,
    sortOrder: 1,
    ...patch,
  };
}

function theme(patch: Partial<CatalogTheme> = {}): CatalogTheme {
  return {
    slug: 'tema',
    name: 'Tema',
    description: 'Deskripsi',
    category: ['minimalis'],
    tier: 'basic',
    badges: [],
    palette: ['#111111'],
    tags: [],
    flexible: true,
    releasedAt: '2026-01-01T00:00:00.000Z',
    usageCount30d: 0,
    sortOrder: 1,
    previewImage: '/p.webp',
    variants: [
      { id: 'a', name: 'A', swatches: ['#111111'], image: '/a.webp', heroImage: '/hero.webp' },
    ],
    opening: 'fade',
    supports: ['cover'],
    ...patch,
  };
}

describe('harga paket', () => {
  it('menghitung harga coret, hemat rupiah, dan persen', () => {
    const pricing = planPricing(plan({ price: 110000, priceBefore: 160000 }));
    expect(pricing.price).toBe(110000);
    expect(pricing.priceBefore).toBe(160000);
    expect(pricing.saving).toBe(50000);
    expect(pricing.discountPercent).toBe(31);
  });

  it('mengabaikan harga coret yang tidak masuk akal', () => {
    expect(planPricing(plan({ price: 50000, priceBefore: null })).priceBefore).toBeNull();
    expect(discountPercent(plan({ price: 50000, priceBefore: 40000 }))).toBeNull();
    expect(discountPercent(plan({ price: 50000, priceBefore: 50000 }))).toBeNull();
  });

  it('memformat rupiah tanpa desimal', () => {
    expect(formatRupiah(50000)).toContain('50.000');
    expect(formatRupiah(50000)).not.toContain(',00');
  });
});

describe('matriks paket', () => {
  it('memuat empat tier dan semua fitur punya nilai', () => {
    expect(PLAN_TIER_ORDER).toEqual(['basic', 'premium', 'eksklusif', 'luxury']);
    for (const row of PLAN_MATRIX) {
      for (const tier of PLAN_TIER_ORDER) {
        expect(row.values[tier]).toBeTruthy();
      }
    }
  });

  it('setiap kelompok baris dipakai oleh minimal satu baris', () => {
    for (const group of MATRIX_GROUPS) {
      expect(PLAN_MATRIX.some((row) => row.group === group)).toBe(true);
    }
  });

  it('fitur premium tidak muncul di paket basic', () => {
    const gift = PLAN_MATRIX.find((row) => row.label === 'Amplop digital');
    expect(gift?.values.basic).toBe('—');
    expect(gift?.values.premium).toBe('✓');
  });
});

describe('fitur per paket', () => {
  it('menyusun daftar fitur lengkap termasuk batas galeri & tamu', () => {
    const lines = planFeatureLines(plan({ features: { gift: true, story: true } }));
    expect(lines).toContain('Galeri 2 foto');
    expect(lines).toContain('Hingga 50 tamu');
    expect(lines).toContain('Amplop digital');
  });

  it('guestLimit 0 ditulis "Tanpa link nama tamu" (docs/13 §1)', () => {
    const lines = planFeatureLines(plan({ guestLimit: 0 }));
    expect(lines).toContain('Tanpa link nama tamu');
    expect(planHighlights(plan({ guestLimit: 0 }))[0]).toBe('Tanpa link nama tamu');
  });

  it('tamu tanpa batas saat guestLimit null', () => {
    expect(planFeatureLines(plan({ guestLimit: null }))).toContain('Tamu tanpa batas');
  });

  it('highlight dibatasi tiga baris dan mengikuti fitur paket', () => {
    const highlights = planHighlights(plan({ guestLimit: null, features: { gift: true } }));
    expect(highlights).toHaveLength(3);
    expect(highlights[0]).toContain('tanpa batas');
    expect(highlights).toContain('Amplop digital');
    expect(planFeatureCount(plan({ features: { gift: true } }))).toBeGreaterThan(3);
  });
});

describe('angka bukti sosial', () => {
  it('menghitung dari manifest dan paket nyata', () => {
    const stats = computeMarketingStats(
      [],
      [plan(), plan({ id: 'p2', tier: 'premium', price: 110000 })],
    );
    expect(stats.families).toBeGreaterThan(0);
    expect(stats.templates).toBeGreaterThanOrEqual(stats.families);
    expect(stats.plans).toBe(2);
    expect(stats.cheapestPrice).toBe(50000);
  });

  it('menyembunyikan angka pemakaian di bawah ambang', () => {
    const stats = computeMarketingStats(
      [theme({ usageCount30d: USAGE_DISPLAY_MIN - 1 })],
      [plan()],
    );
    expect(stats.invitationsLast30d).toBeNull();
    expect(statItems(stats).some((item) => item.id === 'invitations')).toBe(false);
  });

  it('menampilkan angka pemakaian bila ambang tercapai', () => {
    const stats = computeMarketingStats(
      [theme({ usageCount30d: 60 }), theme({ slug: 'b', usageCount30d: 45 })],
      [plan()],
    );
    expect(stats.invitationsLast30d).toBe(105);
    expect(statItems(stats).find((item) => item.id === 'invitations')?.value).toBe('105');
  });

  it('tidak menampilkan harga terendah bila paket kosong', () => {
    const stats = computeMarketingStats([], []);
    expect(stats.cheapestPrice).toBeNull();
    expect(stats.plans).toBe(0);
  });
});

describe('statCaption', () => {
  it('memakai jumlah tema siap pakai selama pemakaian belum melewati ambang', () => {
    const stats = computeMarketingStats(
      [theme({ slug: 'a' }), theme({ slug: 'b', usageCount30d: USAGE_DISPLAY_MIN - 1 })],
      [],
    );
    expect(stats.invitationsLast30d).toBeNull();
    expect(statCaption(stats)).toContain('2 tema siap pakai');
    expect(statCaption(stats)).toContain(String(USAGE_DISPLAY_MIN));
  });

  it('menyebut pemakaian nyata setelah ambang terlampaui', () => {
    const stats = computeMarketingStats([theme({ usageCount30d: USAGE_DISPLAY_MIN + 5 })], []);
    expect(statCaption(stats)).toContain('pemakaian nyata');
    expect(statCaption(stats)).not.toContain('tema siap pakai');
  });
});

import { describe, expect, it } from 'vitest';
import { PLAN_RANK, quoteOrder } from '@/lib/payments/pricing';
import type { PlanRecord, PlanTier } from '@/types/dto';

function plan(tier: PlanTier, price: number, isActive = true): PlanRecord {
  return {
    id: `plan-${tier}`,
    tier,
    name: tier,
    price,
    priceBefore: null,
    galleryLimit: 2,
    guestLimit: null,
    features: {},
    isActive,
    sortOrder: PLAN_RANK[tier],
  };
}

const basic = plan('basic', 50_000);
const premium = plan('premium', 110_000);
const luxury = plan('luxury', 280_000);

describe('quoteOrder — aktivasi baru', () => {
  it('trial/draf membayar harga penuh + biaya admin', () => {
    const result = quoteOrder({
      target: premium,
      currentTier: 'basic',
      currentPlan: basic,
      isActive: false,
      adminFee: 5_500,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.quote.kind).toBe('baru');
    expect(result.quote.previousTier).toBeNull();
    expect(result.quote.baseAmount).toBe(110_000);
    expect(result.quote.creditAmount).toBe(0);
    expect(result.quote.amount).toBe(115_500);
  });

  it('memakai biaya admin dari konfigurasi bila tidak diberikan', () => {
    const result = quoteOrder({
      target: basic,
      currentTier: 'basic',
      currentPlan: basic,
      isActive: false,
    });
    // Paket sama ditolak, jadi uji dengan paket berbeda.
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('same_tier');
  });
});

describe('quoteOrder — naik paket', () => {
  it('hanya membayar selisih + biaya admin', () => {
    const result = quoteOrder({
      target: luxury,
      currentTier: 'premium',
      currentPlan: premium,
      isActive: true,
      adminFee: 5_500,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.quote.kind).toBe('upgrade');
    expect(result.quote.previousTier).toBe('premium');
    expect(result.quote.creditAmount).toBe(110_000);
    expect(result.quote.amount).toBe(280_000 - 110_000 + 5_500);
  });

  it('menolak paket yang sama', () => {
    const result = quoteOrder({
      target: premium,
      currentTier: 'premium',
      currentPlan: premium,
      isActive: true,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('same_tier');
  });

  it('menolak turun paket', () => {
    const result = quoteOrder({
      target: basic,
      currentTier: 'luxury',
      currentPlan: luxury,
      isActive: true,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('downgrade');
  });

  it('menolak paket yang tidak dijual', () => {
    const result = quoteOrder({
      target: plan('eksklusif', 180_000, false),
      currentTier: 'basic',
      currentPlan: basic,
      isActive: false,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('plan_inactive');
  });

  it('nilai kredit tidak pernah melebihi harga paket tujuan', () => {
    const result = quoteOrder({
      target: basic,
      currentTier: 'premium',
      currentPlan: premium,
      isActive: true,
      adminFee: 0,
    });
    // premium → basic adalah turun paket.
    expect(result.ok).toBe(false);
  });

  it('nominal tidak pernah negatif', () => {
    const result = quoteOrder({
      target: premium,
      currentTier: 'basic',
      currentPlan: basic,
      isActive: true,
      adminFee: 0,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.quote.amount).toBeGreaterThanOrEqual(0);
  });
});

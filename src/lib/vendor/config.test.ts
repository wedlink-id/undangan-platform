import { describe, expect, it } from 'vitest';
import {
  FALLBACK_LEVELS,
  FALLBACK_REWARDS,
  discountForLevel,
  levelForActiveCount,
  modalPrice,
  monthsActiveSince,
  nextLevelFor,
  normalizeLevels,
  quoteVendorActivation,
  rewardPoints,
  rewardTierForMonths,
} from '@/lib/vendor/config';

const LEVELS = [
  { level: 'bronze', label: 'Bronze', minActive: 0, discountPct: 2 },
  { level: 'silver', label: 'Silver', minActive: 16, discountPct: 5 },
  { level: 'gold', label: 'Gold', minActive: 50, discountPct: 10 },
];

describe('konfigurasi level vendor (Fase 19)', () => {
  it('level mengikuti konfigurasi, bukan angka hardcode', () => {
    expect(levelForActiveCount(0, LEVELS).level).toBe('bronze');
    expect(levelForActiveCount(15, LEVELS).level).toBe('bronze');
    expect(levelForActiveCount(16, LEVELS).level).toBe('silver');
    expect(levelForActiveCount(49, LEVELS).level).toBe('silver');
    expect(levelForActiveCount(50, LEVELS).level).toBe('gold');
    expect(levelForActiveCount(500, LEVELS).level).toBe('gold');
  });

  it('konfigurasi lain (admin mengubah diskon) langsung terpakai', () => {
    const custom = [{ level: 'mitra', label: 'Mitra', minActive: 0, discountPct: 12.5 }];
    expect(levelForActiveCount(999, custom).discountPct).toBe(12.5);
    expect(discountForLevel('mitra', custom)).toBe(12.5);
    expect(discountForLevel('tidak-ada', custom)).toBe(0);
  });

  it('konfigurasi kosong memakai fallback terdokumentasi', () => {
    expect(normalizeLevels([])).toEqual(FALLBACK_LEVELS);
    expect(levelForActiveCount(3, [])).toEqual(FALLBACK_LEVELS[0]);
  });

  it('normalisasi: urut naik, persen 0–100, level pertama mulai dari 0', () => {
    const messy = [
      { level: 'Gold', label: '', minActive: 40, discountPct: 250 },
      { level: 'bronze', label: 'Bronze', minActive: 10, discountPct: -5 },
    ];
    const normalized = normalizeLevels(messy);
    expect(normalized.map((level) => level.level)).toEqual(['bronze', 'gold']);
    expect(normalized[0]!.minActive).toBe(0);
    expect(normalized[0]!.discountPct).toBe(0);
    expect(normalized[1]!.discountPct).toBe(100);
  });

  it('level berikutnya untuk info naik level', () => {
    expect(nextLevelFor(0, LEVELS)?.level).toBe('silver');
    expect(nextLevelFor(20, LEVELS)?.level).toBe('gold');
    expect(nextLevelFor(60, LEVELS)).toBeNull();
  });

  it('tier reward dihitung dari bulan aktif dan konfigurasi', () => {
    expect(rewardTierForMonths(0, FALLBACK_REWARDS).tier).toBe('mitra');
    expect(rewardTierForMonths(2, FALLBACK_REWARDS).tier).toBe('setia');
    expect(rewardTierForMonths(4, FALLBACK_REWARDS).tier).toBe('andalan');
    expect(rewardTierForMonths(9, FALLBACK_REWARDS).tier).toBe('utama');
    const custom = [{ tier: 'baru', label: 'Baru', minMonths: 0, rewardPct: 33 }];
    expect(rewardTierForMonths(12, custom).rewardPct).toBe(33);
  });

  it('modal = harga paket − diskon level, poin dari nilai aktivasi', () => {
    expect(modalPrice(100_000, 0)).toBe(100_000);
    expect(modalPrice(100_000, 10)).toBe(90_000);
    expect(modalPrice(110_000, 5)).toBe(104_500);
    expect(modalPrice(100_000, 200)).toBe(0);
    expect(rewardPoints(90_000, 4)).toBe(3_600);
    expect(rewardPoints(0, 15)).toBe(0);
  });

  it('bulan aktif dihitung dari tanggal mulai program', () => {
    const now = new Date('2026-06-15T00:00:00.000Z');
    expect(monthsActiveSince('2026-06-01T00:00:00.000Z', now)).toBe(0);
    expect(monthsActiveSince('2026-04-01T00:00:00.000Z', now)).toBe(2);
    expect(monthsActiveSince('2025-06-20T00:00:00.000Z', now)).toBe(11);
    expect(monthsActiveSince('bukan-tanggal', now)).toBe(0);
  });
});

describe('urutan pembayaran vendor: kuota → poin → sisa (Fase 19)', () => {
  const now = new Date('2026-06-15T00:00:00.000Z');

  it('kuota dipakai lebih dulu dan menutup penuh', () => {
    const quote = quoteVendorActivation({
      planPrice: 100_000,
      discountPct: 10,
      pointsBalance: 50_000,
      bundles: [{ id: 'b1', plan: 'premium', remaining: 1, expiresAt: null }],
      plan: 'premium',
      now,
    });
    expect(quote.modal).toBe(90_000);
    expect(quote.bundleId).toBe('b1');
    expect(quote.quotaValue).toBe(90_000);
    expect(quote.pointsUsed).toBe(0);
    expect(quote.remainder).toBe(0);
  });

  it('bundel kedaluwarsa dan paket lain tidak dipakai', () => {
    const quote = quoteVendorActivation({
      planPrice: 100_000,
      discountPct: 0,
      pointsBalance: 0,
      bundles: [
        { id: 'expired', plan: 'premium', remaining: 3, expiresAt: '2026-06-14T00:00:00.000Z' },
        { id: 'other', plan: 'luxury', remaining: 3, expiresAt: null },
      ],
      plan: 'premium',
      now,
    });
    expect(quote.bundleId).toBeNull();
    expect(quote.remainder).toBe(100_000);
  });

  it('tanpa kuota: poin memotong tagihan, tidak pernah melebihi saldo/modal', () => {
    const partial = quoteVendorActivation({
      planPrice: 100_000,
      discountPct: 0,
      pointsBalance: 30_000,
      bundles: [],
      plan: 'premium',
      now,
    });
    expect(partial.pointsUsed).toBe(30_000);
    expect(partial.remainder).toBe(70_000);

    const full = quoteVendorActivation({
      planPrice: 100_000,
      discountPct: 0,
      pointsBalance: 500_000,
      bundles: [],
      plan: 'premium',
      now,
    });
    expect(full.pointsUsed).toBe(100_000);
    expect(full.remainder).toBe(0);

    const limited = quoteVendorActivation({
      planPrice: 100_000,
      discountPct: 0,
      pointsBalance: 90_000,
      bundles: [],
      plan: 'premium',
      pointsToUse: 20_000,
      now,
    });
    expect(limited.pointsUsed).toBe(20_000);
    expect(limited.remainder).toBe(80_000);
  });

  it('bundel terdekat kedaluwarsa dipilih lebih dulu', () => {
    const quote = quoteVendorActivation({
      planPrice: 100_000,
      discountPct: 0,
      pointsBalance: 0,
      bundles: [
        { id: 'later', plan: 'premium', remaining: 1, expiresAt: '2026-12-01T00:00:00.000Z' },
        { id: 'soon', plan: 'premium', remaining: 1, expiresAt: '2026-07-01T00:00:00.000Z' },
      ],
      plan: 'premium',
      now,
    });
    expect(quote.bundleId).toBe('soon');
  });
});

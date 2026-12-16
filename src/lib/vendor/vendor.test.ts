import { describe, expect, it } from 'vitest';
import {
  FALLBACK_LEVELS,
  FALLBACK_REWARDS,
  levelForActiveCount,
  rewardTierForMonths,
} from '@/lib/vendor/config';
import { rewardForMonths, vendorProfit } from '@/lib/vendor/profit';
import { reviewMonth, reviewSchema } from '@/lib/reviews/store';

describe('kalkulator keuntungan vendor', () => {
  const base = {
    planPrice: 110000,
    sellPrice: 200000,
    clientsPerMonth: 10,
    adminFee: 5500,
    paymentMode: 'manual' as const,
  };

  it('modal memakai diskon level awal (Bronze 2%)', () => {
    const result = vendorProfit(base);
    expect(result.modalPerInvitation).toBeCloseTo(110000 * 0.98, 0);
    expect(result.profitPerInvitation).toBeGreaterThan(0);
    expect(result.marginPct).toBeGreaterThan(0);
  });

  it('pembayaran online menambah biaya admin per undangan', () => {
    const manual = vendorProfit(base);
    const online = vendorProfit({ ...base, paymentMode: 'online' });
    expect(online.modalPerInvitation).toBeCloseTo(manual.modalPerInvitation + 5500, 0);
    expect(online.profitPerInvitation).toBeCloseTo(manual.profitPerInvitation - 5500, 0);
  });

  it('bulan pertama = untung per undangan × jumlah klien', () => {
    const result = vendorProfit(base);
    expect(result.month1).toBeCloseTo(result.profitPerInvitation * 10, 0);
    expect(result.months).toHaveLength(12);
  });

  it('level naik saat undangan aktif bertambah, diskon ikut naik', () => {
    const result = vendorProfit({ ...base, clientsPerMonth: 10 });
    // Level dihitung dari undangan aktif di awal bulan: 10 klien/bulan ->
    // Silver (16+) mulai bulan ketiga.
    expect(result.months[0]?.level.id).toBe('bronze');
    expect(result.months[2]?.level.id).toBe('silver');
    expect(result.months[2]?.modalPerInvitation).toBeLessThan(result.modalPerInvitation);
  });

  it('poin reward mengikuti tingkat bulan aktif', () => {
    const result = vendorProfit(base);
    expect(result.pointsYear1).toBeGreaterThan(0);
    expect(result.months[0]?.reward.id).toBe(FALLBACK_REWARDS[0]?.tier);
    expect(result.months[4]?.reward.rewardPct).toBeGreaterThan(
      result.months[0]?.reward.rewardPct ?? 0,
    );
  });

  it('input nol tidak menghasilkan angka negatif atau error', () => {
    const result = vendorProfit({ ...base, planPrice: 0, sellPrice: 0, clientsPerMonth: 0 });
    expect(result.profitPerInvitation).toBe(0);
    expect(result.marginPct).toBe(0);
    expect(result.months.every((month) => Number.isFinite(month.profit))).toBe(true);
  });

  it('level & reward dipilih dari konfigurasi', () => {
    expect(levelForActiveCount(0).level).toBe(FALLBACK_LEVELS[0]?.level);
    expect(levelForActiveCount(120).level).toBe('platinum');
    expect(rewardTierForMonths(0).tier).toBe('mitra');
    expect(rewardForMonths(0).id).toBe('mitra');
    expect(rewardForMonths(6).rewardPct).toBe(15);
  });

  it('kalkulator memakai konfigurasi kustom dari admin', () => {
    const result = vendorProfit({
      ...base,
      levels: [{ level: 'mitra', label: 'Mitra', minActive: 0, discountPct: 20 }],
      tiers: [{ tier: 'satu', label: 'Satu', minMonths: 0, rewardPct: 10 }],
    });
    expect(result.months[0]?.level.label).toBe('Mitra');
    expect(result.modalPerInvitation).toBeCloseTo(110000 * 0.8, 0);
    expect(result.months[0]?.reward.id).toBe('satu');
  });
});

describe('validasi ulasan', () => {
  it('menerima ulasan yang wajar', () => {
    const parsed = reviewSchema.safeParse({
      name: 'Rani',
      stars: '5',
      quote: 'Undangannya ringan dibuka dan tamu mudah menemukan lokasi acara.',
      invitationCode: 'laras-bima',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.stars).toBe(5);
      expect(parsed.data.invitationCode).toBe('laras-bima');
    }
  });

  it('menolak bintang di luar 1–5 dan ulasan terlalu pendek', () => {
    expect(
      reviewSchema.safeParse({ name: 'A', stars: 6, quote: 'cukup bagus sekali ya' }).success,
    ).toBe(false);
    expect(reviewSchema.safeParse({ name: 'Rani', stars: 4, quote: 'bagus' }).success).toBe(false);
  });

  it('kode undangan kosong menjadi null', () => {
    const parsed = reviewSchema.parse({
      name: 'Rani',
      stars: 4,
      quote: 'Proses membuat undangan cepat dan hasilnya rapi sekali.',
      invitationCode: '   ',
    });
    expect(parsed.invitationCode).toBeNull();
  });

  it('label bulan memakai bahasa Indonesia', () => {
    expect(reviewMonth('2026-03-05T00:00:00.000Z')).toBe('Maret 2026');
  });
});

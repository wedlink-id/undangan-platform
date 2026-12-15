/**
 * Konfigurasi program vendor (docs/17 §3–4).
 *
 * Angka level & poin adalah **contoh bawaan** yang nantinya dibaca dari tabel
 * `vendor_levels` / `vendor_reward_tiers`. Selama tabel itu belum ada, nilai di
 * sini dipakai apa adanya oleh kalkulator — dan ditampilkan sebagai "angka
 * contoh" di UI, bukan janji.
 */
export interface VendorLevel {
  id: string;
  label: string;
  minActive: number;
  discountPct: number;
}

export const VENDOR_LEVELS: VendorLevel[] = [
  { id: 'bronze', label: 'Bronze', minActive: 0, discountPct: 2 },
  { id: 'silver', label: 'Silver', minActive: 16, discountPct: 5 },
  { id: 'gold', label: 'Gold', minActive: 50, discountPct: 10 },
  { id: 'platinum', label: 'Platinum', minActive: 100, discountPct: 20 },
];

export interface RewardTier {
  id: string;
  label: string;
  minMonthsActive: number;
  rewardPct: number;
}

export const REWARD_TIERS: RewardTier[] = [
  { id: 'mitra', label: 'Mitra', minMonthsActive: 0, rewardPct: 2 },
  { id: 'setia', label: 'Setia', minMonthsActive: 2, rewardPct: 4 },
  { id: 'andalan', label: 'Andalan', minMonthsActive: 4, rewardPct: 7 },
  { id: 'utama', label: 'Utama', minMonthsActive: 5, rewardPct: 15 },
];

/** Level berdasarkan jumlah undangan aktif. */
export function levelForActiveCount(activeCount: number): VendorLevel {
  return [...VENDOR_LEVELS]
    .reverse()
    .find((level) => activeCount >= level.minActive) as VendorLevel;
}

/** Tingkat reward berdasarkan bulan aktif program. */
export function rewardForMonths(monthsActive: number): RewardTier {
  return [...REWARD_TIERS]
    .reverse()
    .find((tier) => monthsActive >= tier.minMonthsActive) as RewardTier;
}

import {
  FALLBACK_LEVELS,
  FALLBACK_REWARDS,
  levelForActiveCount as levelForCount,
  rewardTierForMonths,
  type LevelConfig,
  type RewardConfig,
} from '@/lib/vendor/config';

export interface ProfitInput {
  /** Harga paket platform (modal dasar), dari tabel `plans`. */
  planPrice: number;
  /** Harga jual vendor ke klien. */
  sellPrice: number;
  /** Jumlah klien per bulan. */
  clientsPerMonth: number;
  /** Biaya admin pembayaran online per transaksi (0 bila transfer manual). */
  adminFee: number;
  /** Mode pembayaran: online menambah biaya admin per undangan. */
  paymentMode: 'online' | 'manual';
  /** Undangan aktif yang sudah dimiliki sebelum simulasi. */
  startingActive?: number;
  /** Konfigurasi level dari database (default: nilai terdokumentasi). */
  levels?: readonly LevelConfig[];
  /** Konfigurasi tier reward dari database. */
  tiers?: readonly RewardConfig[];
}

export interface ProfitMonth {
  month: number;
  level: VendorLevel;
  reward: RewardTier;
  clients: number;
  /** Undangan aktif kumulatif di akhir bulan. */
  activeTotal: number;
  modalPerInvitation: number;
  profitPerInvitation: number;
  profit: number;
  points: number;
}

export interface ProfitResult {
  modalPerInvitation: number;
  profitPerInvitation: number;
  marginPct: number;
  month1: number;
  year1: number;
  pointsYear1: number;
  months: ProfitMonth[];
}

/**
 * Simulasi keuntungan vendor 12 bulan. Diskon level dihitung ulang setiap bulan
 * dari jumlah undangan aktif (bukan hardcode), poin reward dari nilai aktivasi.
 */
export function vendorProfit(input: ProfitInput): ProfitResult {
  const clients = Math.max(0, Math.round(input.clientsPerMonth));
  const sellPrice = Math.max(0, input.sellPrice);
  const planPrice = Math.max(0, input.planPrice);
  const adminFee = input.paymentMode === 'online' ? Math.max(0, input.adminFee) : 0;
  let activeTotal = Math.max(0, input.startingActive ?? 0);

  const months: ProfitMonth[] = [];
  let pointsYear1 = 0;

  for (let month = 1; month <= 12; month += 1) {
    const levelRow = levelForCount(activeTotal, input.levels ?? FALLBACK_LEVELS);
    const rewardRow = rewardTierForMonths(month - 1, input.tiers ?? FALLBACK_REWARDS);
    const level = {
      id: levelRow.level,
      label: levelRow.label,
      minActive: levelRow.minActive,
      discountPct: levelRow.discountPct,
    };
    const reward = {
      id: rewardRow.tier,
      label: rewardRow.label,
      minMonthsActive: rewardRow.minMonths,
      rewardPct: rewardRow.rewardPct,
    };
    const modalPerInvitation = planPrice * (1 - level.discountPct / 100) + adminFee;
    const profitPerInvitation = sellPrice - modalPerInvitation;
    const profit = profitPerInvitation * clients;
    // Poin = persen dari nilai aktivasi (harga jual), 1 poin = Rp1.
    const points = Math.round((sellPrice * clients * reward.rewardPct) / 100);
    activeTotal += clients;

    months.push({
      month,
      level,
      reward,
      clients,
      activeTotal,
      modalPerInvitation,
      profitPerInvitation,
      profit,
      points,
    });
    pointsYear1 += points;
  }

  const first = months[0] as ProfitMonth;
  return {
    modalPerInvitation: first.modalPerInvitation,
    profitPerInvitation: first.profitPerInvitation,
    marginPct: sellPrice > 0 ? Math.round((first.profitPerInvitation / sellPrice) * 100) : 0,
    month1: first.profit,
    year1: months.reduce((total, month) => total + month.profit, 0),
    pointsYear1,
    months,
  };
}

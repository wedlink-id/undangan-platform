/**
 * Kalkulator keuntungan vendor (docs/17 §4).
 *
 * Semua angka (level/diskon/tier reward) dibaca dari konfigurasi `vendor_levels`
 * & `vendor_reward_tiers` yang dikelola super admin lewat `lib/vendor/config`.
 * Tidak ada angka level/diskon yang di-hardcode di sini; `FALLBACK_*` hanya
 * dipakai saat tabel konfigurasi kosong (database baru).
 */
import {
  FALLBACK_LEVELS,
  FALLBACK_REWARDS,
  levelForActiveCount,
  rewardTierForMonths,
  type LevelConfig,
  type RewardConfig,
} from '@/lib/vendor/config';

/** Bentuk level untuk tampilan kalkulator (turunan `LevelConfig`). */
export interface VendorLevel {
  id: string;
  label: string;
  minActive: number;
  discountPct: number;
}

/** Bentuk tier reward untuk tampilan kalkulator (turunan `RewardConfig`). */
export interface RewardTier {
  id: string;
  label: string;
  minMonthsActive: number;
  rewardPct: number;
}

/** Level dari konfigurasi (default: nilai terdokumentasi bila tabel kosong). */
export function levelForActive(
  activeCount: number,
  levels: readonly LevelConfig[] = FALLBACK_LEVELS,
): VendorLevel {
  const row = levelForActiveCount(activeCount, levels);
  return {
    id: row.level,
    label: row.label,
    minActive: row.minActive,
    discountPct: row.discountPct,
  };
}

/** Tier reward dari konfigurasi. */
export function rewardForMonths(
  monthsActive: number,
  tiers: readonly RewardConfig[] = FALLBACK_REWARDS,
): RewardTier {
  const row = rewardTierForMonths(monthsActive, tiers);
  return {
    id: row.tier,
    label: row.label,
    minMonthsActive: row.minMonths,
    rewardPct: row.rewardPct,
  };
}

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
    const level = levelForActive(activeTotal, input.levels ?? FALLBACK_LEVELS);
    const reward = rewardForMonths(month - 1, input.tiers ?? FALLBACK_REWARDS);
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

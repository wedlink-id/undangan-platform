/**
 * Konfigurasi program vendor (docs/17 §3–4).
 *
 * Semua angka berasal dari tabel `vendor_levels` & `vendor_reward_tiers` yang
 * diubah super admin. Nilai di `FALLBACK_*` hanya dipakai bila tabel kosong
 * (mis. database baru) dan ditandai di UI, tidak pernah dijadikan sumber
 * kebenaran saat konfigurasi tersedia.
 */

export interface LevelConfig {
  level: string;
  label: string;
  /** Jumlah undangan aktif minimum untuk level ini. */
  minActive: number;
  /** Diskon modal dalam persen (0–100). */
  discountPct: number;
}

export interface RewardConfig {
  tier: string;
  label: string;
  /** Bulan aktif minimum sejak program dimulai. */
  minMonths: number;
  /** Persen poin dari nilai aktivasi (0–100). */
  rewardPct: number;
}

export const FALLBACK_LEVELS: LevelConfig[] = [
  { level: 'bronze', label: 'Bronze', minActive: 0, discountPct: 2 },
  { level: 'silver', label: 'Silver', minActive: 16, discountPct: 5 },
  { level: 'gold', label: 'Gold', minActive: 50, discountPct: 10 },
  { level: 'platinum', label: 'Platinum', minActive: 100, discountPct: 20 },
];

export const FALLBACK_REWARDS: RewardConfig[] = [
  { tier: 'mitra', label: 'Mitra', minMonths: 0, rewardPct: 2 },
  { tier: 'setia', label: 'Setia', minMonths: 2, rewardPct: 4 },
  { tier: 'andalan', label: 'Andalan', minMonths: 4, rewardPct: 7 },
  { tier: 'utama', label: 'Utama', minMonths: 5, rewardPct: 15 },
];

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

/** Rapikan konfigurasi dari database (urutan naik, persen dibatasi 0–100). */
export function normalizeLevels(rows: readonly LevelConfig[]): LevelConfig[] {
  const cleaned = rows
    .filter((row) => row.level.trim() !== '')
    .map((row) => ({
      level: row.level.trim().toLowerCase(),
      label: row.label.trim() || row.level,
      minActive: Math.max(0, Math.floor(row.minActive)),
      discountPct: clampPct(row.discountPct),
    }))
    .sort((a, b) => a.minActive - b.minActive);
  const unique = cleaned.filter(
    (row, index) => cleaned.findIndex((item) => item.level === row.level) === index,
  );
  if (unique.length === 0) return FALLBACK_LEVELS;
  // Level pertama wajib mulai dari 0 supaya setiap vendor punya level.
  if (unique[0]!.minActive !== 0) unique[0] = { ...unique[0]!, minActive: 0 };
  return unique;
}

export function normalizeRewards(rows: readonly RewardConfig[]): RewardConfig[] {
  const cleaned = rows
    .filter((row) => row.tier.trim() !== '')
    .map((row) => ({
      tier: row.tier.trim().toLowerCase(),
      label: row.label.trim() || row.tier,
      minMonths: Math.max(0, Math.floor(row.minMonths)),
      rewardPct: clampPct(row.rewardPct),
    }))
    .sort((a, b) => a.minMonths - b.minMonths);
  const unique = cleaned.filter(
    (row, index) => cleaned.findIndex((item) => item.tier === row.tier) === index,
  );
  if (unique.length === 0) return FALLBACK_REWARDS;
  if (unique[0]!.minMonths !== 0) unique[0] = { ...unique[0]!, minMonths: 0 };
  return unique;
}

/** Level berlaku untuk jumlah undangan aktif tertentu (konfigurasi, bukan hardcode). */
export function levelForActiveCount(
  activeCount: number,
  levels: readonly LevelConfig[] = FALLBACK_LEVELS,
): LevelConfig {
  const sorted = normalizeLevels(levels);
  const count = Math.max(0, Math.floor(activeCount));
  let current = sorted[0]!;
  for (const level of sorted) {
    if (count >= level.minActive) current = level;
  }
  return current;
}

/** Level berikutnya yang belum dicapai (null bila sudah tertinggi). */
export function nextLevelFor(
  activeCount: number,
  levels: readonly LevelConfig[] = FALLBACK_LEVELS,
): LevelConfig | null {
  const sorted = normalizeLevels(levels);
  return sorted.find((level) => level.minActive > activeCount) ?? null;
}

export function discountForLevel(
  levelId: string,
  levels: readonly LevelConfig[] = FALLBACK_LEVELS,
): number {
  const found = normalizeLevels(levels).find((level) => level.level === levelId);
  return found?.discountPct ?? 0;
}

/** Tier reward berdasarkan bulan aktif program. */
export function rewardTierForMonths(
  monthsActive: number,
  tiers: readonly RewardConfig[] = FALLBACK_REWARDS,
): RewardConfig {
  const sorted = normalizeRewards(tiers);
  const months = Math.max(0, Math.floor(monthsActive));
  let current = sorted[0]!;
  for (const tier of sorted) {
    if (months >= tier.minMonths) current = tier;
  }
  return current;
}

/** Modal per undangan setelah diskon level (dibulatkan ke rupiah). */
export function modalPrice(planPrice: number, discountPct: number): number {
  const price = Math.max(0, planPrice);
  return Math.max(0, Math.round(price * (1 - clampPct(discountPct) / 100)));
}

/** Poin yang didapat dari sebuah aktivasi. */
export function rewardPoints(amount: number, rewardPct: number): number {
  return Math.max(0, Math.round(Math.max(0, amount) * (clampPct(rewardPct) / 100)));
}

export interface QuotaBundleLike {
  id: string;
  plan: string;
  remaining: number;
  expiresAt: string | null;
}

export interface ActivationQuoteInput {
  planPrice: number;
  discountPct: number;
  /** Saldo poin vendor saat ini. */
  pointsBalance: number;
  /** Bundel kuota vendor (semua paket); yang kedaluwarsa diabaikan. */
  bundles: readonly QuotaBundleLike[];
  plan: string;
  /** Batas poin yang mau dipakai (default: sebanyak mungkin). */
  pointsToUse?: number;
  /** Waktu acuan untuk cek kedaluwarsa. */
  now?: Date;
}

export interface ActivationQuote {
  /** Harga paket sebelum diskon. */
  planPrice: number;
  discountPct: number;
  /** Modal setelah diskon level. */
  modal: number;
  /** Bundel kuota yang dipakai (null bila tidak ada). */
  bundleId: string | null;
  /** Nilai yang ditutup kuota (0 atau sebesar modal). */
  quotaValue: number;
  pointsUsed: number;
  /** Sisa yang harus dibayar (manual/otomatis). */
  remainder: number;
}

/**
 * Urutan pembayaran vendor (docs/17 §6): **kuota dulu → poin → bayar sisa**.
 * Satu aktivasi memakai satu unit bundel; poin hanya dipakai bila kuota tidak
 * menutup penuh, dan tidak pernah melebihi modal atau saldo.
 */
export function quoteVendorActivation(input: ActivationQuoteInput): ActivationQuote {
  const modal = modalPrice(input.planPrice, input.discountPct);
  const now = input.now ?? new Date();

  const usable = input.bundles
    .filter((bundle) => bundle.plan === input.plan && bundle.remaining > 0)
    .filter((bundle) => !bundle.expiresAt || new Date(bundle.expiresAt).getTime() > now.getTime())
    .sort((a, b) => {
      const aExpiry = a.expiresAt ? new Date(a.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
      const bExpiry = b.expiresAt ? new Date(b.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
      return aExpiry - bExpiry;
    });

  const bundle = usable[0] ?? null;
  // Satu unit kuota menutup satu aktivasi penuh (modal).
  const afterQuota = bundle ? 0 : modal;
  const availablePoints = Math.max(0, Math.floor(input.pointsBalance));
  const wanted = Math.min(
    availablePoints,
    typeof input.pointsToUse === 'number' ? Math.max(0, Math.floor(input.pointsToUse)) : Infinity,
  );
  const pointsUsed = Math.min(wanted, afterQuota);
  const remainder = Math.max(0, afterQuota - pointsUsed);

  return {
    planPrice: Math.max(0, input.planPrice),
    discountPct: clampPct(input.discountPct),
    modal,
    bundleId: bundle?.id ?? null,
    quotaValue: bundle ? modal : 0,
    pointsUsed,
    remainder,
  };
}

/** Bulan aktif program sejak tanggal mulai (dibulatkan ke bawah). */
export function monthsActiveSince(startedAt: string | Date, now: Date = new Date()): number {
  const start = startedAt instanceof Date ? startedAt : new Date(startedAt);
  if (Number.isNaN(start.getTime())) return 0;
  const months =
    (now.getFullYear() - start.getFullYear()) * 12 +
    (now.getMonth() - start.getMonth()) -
    (now.getDate() < start.getDate() ? 1 : 0);
  return Math.max(0, months);
}

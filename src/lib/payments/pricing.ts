import type { PlanRecord, PlanTier } from '@/types/dto';

/**
 * Konfigurasi pembayaran manual (Fase 8A).
 * Semua nilai bisa diubah lewat environment tanpa menyentuh kode — harga paket
 * sendiri tetap dibaca dari tabel `plans`, bukan dari sini.
 */
function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function envText(name: string, fallback: string): string {
  const raw = process.env[name];
  return raw && raw.trim() ? raw.trim() : fallback;
}

export const PAYMENT_SETTINGS = {
  bankName: envText('NEXT_PUBLIC_PAYMENT_BANK_NAME', 'BCA'),
  accountNumber: envText('NEXT_PUBLIC_PAYMENT_ACCOUNT_NUMBER', '0000000000'),
  accountHolder: envText('NEXT_PUBLIC_PAYMENT_ACCOUNT_HOLDER', 'Undangan Digital'),
  /** Biaya admin transfer manual (docs/13 "catatan biaya admin"). */
  adminFee: envInt('NEXT_PUBLIC_PAYMENT_ADMIN_FEE', 5500),
  /** Bukti transfer maksimal 5 MB (JPG/PNG/PDF). */
  maxProofBytes: 5 * 1024 * 1024,
  proofMimes: ['image/jpeg', 'image/png', 'application/pdf'] as const,
} as const;

/** Urutan paket untuk menentukan naik/turun paket. */
export const PLAN_RANK: Record<PlanTier, number> = {
  basic: 1,
  premium: 2,
  eksklusif: 3,
  luxury: 4,
};

export function planRank(tier: PlanTier): number {
  return PLAN_RANK[tier];
}

export interface OrderQuote {
  kind: 'baru' | 'upgrade';
  tier: PlanTier;
  previousTier: PlanTier | null;
  baseAmount: number;
  creditAmount: number;
  adminFee: number;
  amount: number;
}

export type QuoteFailure = 'plan_inactive' | 'same_tier' | 'downgrade';

export type QuoteResult =
  { ok: true; quote: OrderQuote } | { ok: false; code: QuoteFailure; message: string };

export interface QuoteOrderInput {
  target: Pick<PlanRecord, 'tier' | 'price' | 'isActive'>;
  currentTier: PlanTier;
  currentPlan: Pick<PlanRecord, 'price'> | null;
  /** Undangan sudah aktif → order naik paket (selisih harga, bukan harga penuh). */
  isActive: boolean;
  adminFee?: number;
}

/**
 * Hitung nominal order. Aturan (docs/13 "Naik paket: bayar selisih"):
 * - Hanya boleh naik paket; turun paket & paket sama ditolak.
 * - Trial/draf → bayar harga penuh paket tujuan.
 * - Sudah aktif → bayar selisih (harga tujuan − harga paket aktif) + biaya admin.
 * - Slug undangan tidak pernah berubah di sini (tidak menyentuh slug sama sekali).
 */
export function quoteOrder(input: QuoteOrderInput): QuoteResult {
  const { target, currentTier, currentPlan, isActive } = input;
  const adminFee = input.adminFee ?? PAYMENT_SETTINGS.adminFee;

  if (!target.isActive) {
    return { ok: false, code: 'plan_inactive', message: 'Paket ini sedang tidak dijual.' };
  }

  const targetRank = planRank(target.tier);
  const currentRank = planRank(currentTier);

  if (target.tier === currentTier) {
    return {
      ok: false,
      code: 'same_tier',
      message: 'Undangan sudah memakai paket ini.',
    };
  }

  if (targetRank < currentRank) {
    return {
      ok: false,
      code: 'downgrade',
      message: 'Turun paket tidak didukung. Pilih paket yang lebih tinggi.',
    };
  }

  const baseAmount = Math.max(0, target.price);
  const creditAmount =
    isActive && currentPlan ? Math.max(0, Math.min(currentPlan.price, baseAmount)) : 0;
  const amount = Math.max(0, baseAmount - creditAmount + adminFee);

  return {
    ok: true,
    quote: {
      kind: isActive ? 'upgrade' : 'baru',
      tier: target.tier,
      previousTier: isActive ? currentTier : null,
      baseAmount,
      creditAmount,
      adminFee,
      amount,
    },
  };
}

/** Format rupiah ringkas untuk UI (tanpa desimal, locale id-ID). */
export function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

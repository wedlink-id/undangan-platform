import type { PlanRecord, PlanTier } from '@/types/dto';

/**
 * Matriks paket untuk tabel perbandingan `/pricelist` (docs/13 §1).
 * Nilai di sini adalah SALINAN dokumentasi produk (bukan sumber kebenaran
 * gating): gating tetap dibaca dari `plans.features` di server. Dipakai hanya
 * untuk tabel marketing supaya pembeli melihat gambaran lengkap.
 */
export interface MatrixRow {
  label: string;
  values: Record<PlanTier, string>;
  /** Kelompok baris di tabel perbandingan. */
  group: string;
}

const YES = '✓';
const NO = '—';

export const PLAN_MATRIX: MatrixRow[] = [
  {
    group: 'Desain',
    label: 'Tema standar',
    values: { basic: YES, premium: YES, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Desain',
    label: 'Tema premium',
    values: { basic: NO, premium: YES, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Desain',
    label: 'Tema eksklusif',
    values: { basic: NO, premium: NO, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Desain',
    label: 'Tema luxury',
    values: { basic: NO, premium: NO, eksklusif: 'satuan', luxury: YES },
  },
  {
    group: 'Desain',
    label: 'Ganti gambar latar tiap bagian',
    values: { basic: NO, premium: NO, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Desain',
    label: 'Unggah lagu sendiri',
    values: { basic: NO, premium: YES, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Desain',
    label: 'Dua bahasa (ID/EN)',
    values: { basic: NO, premium: NO, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Desain',
    label: 'Cover video',
    values: { basic: NO, premium: NO, eksklusif: NO, luxury: YES },
  },

  {
    group: 'Isi undangan',
    label: 'Kutipan, mempelai, detail acara',
    values: { basic: YES, premium: YES, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Isi undangan',
    label: 'Musik dari daftar',
    values: { basic: YES, premium: YES, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Isi undangan',
    label: 'Catatan saat undangan dibuka',
    values: { basic: YES, premium: YES, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Isi undangan',
    label: 'Petunjuk arah & simpan ke kalender',
    values: { basic: YES, premium: YES, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Isi undangan',
    label: 'Galeri foto',
    values: { basic: '2', premium: '10', eksklusif: '20', luxury: '20' },
  },
  {
    group: 'Isi undangan',
    label: 'Ucapan & doa',
    values: { basic: NO, premium: YES, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Isi undangan',
    label: 'Amplop digital',
    values: { basic: NO, premium: YES, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Isi undangan',
    label: 'Love story',
    values: { basic: NO, premium: YES, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Isi undangan',
    label: 'Siaran langsung',
    values: { basic: NO, premium: NO, eksklusif: YES, luxury: YES },
  },

  {
    group: 'Tamu',
    label: 'RSVP',
    values: { basic: YES, premium: YES, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Tamu',
    label: 'Link nama tamu',
    values: { basic: NO, premium: '100', eksklusif: '∞', luxury: '∞' },
  },
  {
    group: 'Tamu',
    label: 'Impor Excel/CSV',
    values: { basic: NO, premium: YES, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Tamu',
    label: 'Kirim massal WhatsApp + jadwal',
    values: { basic: NO, premium: YES, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Tamu',
    label: 'Tamu private (hanya terdaftar)',
    values: { basic: NO, premium: YES, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Tamu',
    label: 'Versi per kelompok tamu',
    values: { basic: NO, premium: NO, eksklusif: NO, luxury: YES },
  },
  {
    group: 'Tamu',
    label: 'Denah meja & menu tamu',
    values: { basic: NO, premium: NO, eksklusif: NO, luxury: YES },
  },
  {
    group: 'Tamu',
    label: 'Disposable camera (15 foto/tamu)',
    values: { basic: NO, premium: NO, eksklusif: NO, luxury: YES },
  },

  {
    group: 'Tambahan',
    label: 'Domain sendiri',
    values: { basic: NO, premium: 'berbayar', eksklusif: 'berbayar', luxury: 'gratis aktivasi' },
  },
  {
    group: 'Tambahan',
    label: 'Undangan versi gambar',
    values: { basic: NO, premium: NO, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Tambahan',
    label: 'Studio drag & drop',
    values: { basic: NO, premium: NO, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Tambahan',
    label: 'Prioritas bantuan',
    values: { basic: NO, premium: NO, eksklusif: YES, luxury: YES },
  },
  {
    group: 'Tambahan',
    label: 'Reveal Date',
    values: { basic: NO, premium: NO, eksklusif: NO, luxury: YES },
  },
  {
    group: 'Tambahan',
    label: 'URL rapi tanpa kode acak',
    values: { basic: NO, premium: NO, eksklusif: NO, luxury: YES },
  },
  {
    group: 'Tambahan',
    label: 'Buku tamu digital hari H',
    values: { basic: NO, premium: NO, eksklusif: NO, luxury: 'add-on' },
  },
];

/** Urutan kelompok di tabel perbandingan. */
export const MATRIX_GROUPS = [...new Set(PLAN_MATRIX.map((row) => row.group))];

export const PLAN_TIER_ORDER: PlanTier[] = ['basic', 'premium', 'eksklusif', 'luxury'];

export const TIER_LABEL: Record<PlanTier, string> = {
  basic: 'Basic',
  premium: 'Premium',
  eksklusif: 'Eksklusif',
  luxury: 'Luxury',
};

/**
 * Tier yang ditandai "Rekomendasi" (pilihan redaksi, bukan klaim pemakaian —
 * angka pemakaian hanya boleh dari data nyata).
 */
export const RECOMMENDED_TIER: PlanTier = 'eksklusif';

/**
 * Hitung penghematan dari harga coret. Mengembalikan `null` bila tidak ada
 * harga coret atau angkanya tidak masuk akal (coret ≤ harga normal).
 */
export function discountPercent(plan: Pick<PlanRecord, 'price' | 'priceBefore'>): number | null {
  if (!plan.priceBefore || plan.priceBefore <= plan.price) return null;
  const percent = Math.round(((plan.priceBefore - plan.price) / plan.priceBefore) * 100);
  return percent >= 1 ? percent : null;
}

/** Rincian biaya: harga promo, harga coret, dan hemat rupiah. */
export interface PlanPricing {
  price: number;
  priceBefore: number | null;
  saving: number;
  discountPercent: number | null;
}

export function planPricing(plan: Pick<PlanRecord, 'price' | 'priceBefore'>): PlanPricing {
  const hasBefore = Boolean(plan.priceBefore && plan.priceBefore > plan.price);
  return {
    price: plan.price,
    priceBefore: hasBefore ? plan.priceBefore : null,
    saving: hasBefore ? (plan.priceBefore as number) - plan.price : 0,
    discountPercent: discountPercent(plan),
  };
}

export function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

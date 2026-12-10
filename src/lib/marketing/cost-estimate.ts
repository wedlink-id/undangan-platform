import type { PlanTier } from '@/types/dto';

/**
 * Kalkulator biaya pembeli (docs/22 §2, ROADMAP Fase 26C).
 *
 * Prinsipnya sama dengan seluruh halaman harga: **tidak ada angka karangan**.
 * - Harga paket datang dari tabel `plans` (bukan dari file ini).
 * - Biaya admin datang dari konfigurasi pembayaran (`PAYMENT_SETTINGS`).
 * - Harga add-on datang dari environment. Selama pemilik belum menetapkan
 *   harganya, add-on tampil "harga menyusul" dan **tidak** dijumlahkan —
 *   lebih baik kosong daripada angka palsu yang terlanjur dijanjikan.
 */

export type AddonId = 'buku-tamu' | 'reveal-date' | 'domain';

export interface CostAddon {
  id: AddonId;
  label: string;
  description: string;
  /** null = harga belum ditetapkan pemilik → belum bisa dipilih. */
  price: number | null;
  /** Variabel environment yang mengisi harga ini (untuk dokumentasi). */
  envKey: string;
}

export const ADDON_ENV_KEYS: Record<AddonId, string> = {
  'buku-tamu': 'NEXT_PUBLIC_ADDON_BUKU_TAMU_PRICE',
  'reveal-date': 'NEXT_PUBLIC_ADDON_REVEAL_DATE_PRICE',
  domain: 'NEXT_PUBLIC_ADDON_DOMAIN_PRICE',
};

/** Urutan tampil add-on di kalkulator (stabil, tidak bergantung urutan objek). */
const ADDON_ORDER: readonly AddonId[] = ['buku-tamu', 'reveal-date', 'domain'];

const ADDON_COPY: Record<AddonId, { label: string; description: string }> = {
  'buku-tamu': {
    label: 'Buku tamu digital',
    description: 'Aplikasi usher, check-in QR, layar sapa, dan laporan kehadiran di hari H.',
  },
  'reveal-date': {
    label: 'Reveal Date',
    description: 'Video save-the-date dari nama dan tanggal Anda, siap dibagikan.',
  },
  domain: {
    label: 'Domain sendiri',
    description: 'Alamat undangan memakai domain Anda sendiri, termasuk pengaturan DNS.',
  },
};

/** Baca harga dari env; nilai kosong/0/bukan angka → null (belum ditetapkan). */
export function parseAddonPrice(raw: string | undefined): number | null {
  if (raw === undefined) return null;
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const value = Number(trimmed.replace(/[.\s]/g, ''));
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value);
}

/** Daftar add-on yang bisa dipilih pembeli, beserta harga (bila sudah ditetapkan). */
export function costAddons(env: Record<string, string | undefined> = process.env): CostAddon[] {
  return ADDON_ORDER.map((id) => ({
    id,
    label: ADDON_COPY[id].label,
    description: ADDON_COPY[id].description,
    price: parseAddonPrice(env[ADDON_ENV_KEYS[id]]),
    envKey: ADDON_ENV_KEYS[id],
  }));
}

export interface CostInput {
  /** Harga paket terpilih dari tabel `plans`. */
  planPrice: number;
  /** Add-on yang dipilih pembeli (id). */
  selectedAddonIds: readonly string[];
  /** Katalog add-on lengkap; yang dipilih tapi belum berharga akan diabaikan. */
  addons: readonly CostAddon[];
  /** Biaya admin dari `PAYMENT_SETTINGS.adminFee`. */
  adminFee: number;
}

export interface CostLine {
  id: string;
  label: string;
  amount: number;
}

export interface CostBreakdown {
  planPrice: number;
  /** Baris add-on yang benar-benar dijumlahkan (sudah berharga). */
  addonLines: CostLine[];
  /** Add-on yang dipilih tetapi harganya belum ditetapkan → tidak dijumlahkan. */
  unavailableAddonIds: string[];
  subtotal: number;
  adminFee: number;
  total: number;
}

/** Hitung total transparan: paket + add-on berharga + biaya admin. */
export function estimateCost(input: CostInput): CostBreakdown {
  const planPrice = Math.max(0, Math.round(input.planPrice));
  const adminFee = Math.max(0, Math.round(input.adminFee));
  const selected = new Set(input.selectedAddonIds);

  const addonLines: CostLine[] = [];
  const unavailableAddonIds: string[] = [];

  for (const addon of input.addons) {
    if (!selected.has(addon.id)) continue;
    if (addon.price === null) {
      unavailableAddonIds.push(addon.id);
      continue;
    }
    addonLines.push({ id: addon.id, label: addon.label, amount: addon.price });
  }

  const addonTotal = addonLines.reduce((total, line) => total + line.amount, 0);
  const subtotal = planPrice + addonTotal;

  return {
    planPrice,
    addonLines,
    unavailableAddonIds,
    subtotal,
    adminFee,
    total: subtotal + adminFee,
  };
}

export const PLAN_TIER_LABEL: Record<PlanTier, string> = {
  basic: 'Basic',
  premium: 'Premium',
  eksklusif: 'Eksklusif',
  luxury: 'Luxury',
};

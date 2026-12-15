import type { ContentOverride, InvitationContent, SectionKey } from '@/types/section-data';

/** Tier paket (docs/04 §3). `trial` adalah STATUS, bukan tier. */
export type PlanTier = 'basic' | 'premium' | 'eksklusif' | 'luxury';
export type InvitationStatus = 'draft' | 'trial' | 'active' | 'expired';
export type UserRole = 'super_admin' | 'reseller' | 'client';
export type Lang = 'id' | 'en';
export type RsvpStatus = 'pending' | 'hadir' | 'tidak' | 'ragu';

export type MotionIntensity = 'low' | 'medium' | 'high';

export interface InvitationDesign {
  colors?: Partial<Record<'primary' | 'accent' | 'bg' | 'surface' | 'text' | 'muted', string>>;
  fonts?: Partial<Record<'display' | 'body' | 'script', string>>;
  background?: string;
  /** Intensitas animasi yang dipilih pemilik (menimpa manifest tema). */
  motion?: MotionIntensity;
  /** Varian warna keluarga tema (docs/12 §3). Kosong = varian default manifest. */
  colorwayId?: string;
  /** Preset tata letak aktif per section. Kosong = default manifest. */
  layouts?: Partial<Record<SectionKey, string>>;
  /**
   * Opsi tampilan per tema (Fase 25C). Nilai divalidasi terhadap manifest tema
   * aktif; kunci asing dibuang sehingga ganti tema aman.
   */
  options?: Record<string, string | number | boolean>;
}

export interface MusicConfig {
  url?: string;
  title?: string;
  muted?: boolean;
}

/** Undangan untuk pemilik (dashboard). */
/** Status domain kustom (Fase 18). */
export type DomainStatus = 'none' | 'pending' | 'verified' | 'active' | 'failed';

export interface InvitationDTO {
  id: string;
  ownerId: string;
  slug: string;
  themeSlug: string;
  plan: PlanTier;
  status: InvitationStatus;
  lang: Lang;
  content: InvitationContent;
  design: InvitationDesign;
  sectionOrder: string[];
  sectionVisible: Record<string, boolean>;
  music: MusicConfig;
  /** Bila true, halaman undangan boleh diindeks mesin pencari (default false). */
  isIndexable: boolean;
  /** Bila true, hanya tamu terdaftar dengan kode valid yang bisa membuka. */
  isPrivate: boolean;
  /** Domain kustom aktif/menunggu (null = memakai domain platform). */
  customDomain: string | null;
  /** Status verifikasi domain kustom. */
  domainStatus: DomainStatus;
  /** Siapa yang membayar aktivasi (Fase 19): klien atau vendornya. */
  activationPaidBy?: 'client' | 'vendor' | null;
  /** Kapan status domain terakhir diperiksa. */
  domainCheckedAt: string | null;
  /** Pesan galat dari penyedia domain (ditampilkan ke pemilik). */
  domainError: string | null;
  trialEndsAt: string | null;
  activatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Vendor yang membuat undangan ini (null = milik klien langsung). */
  vendorId?: string | null;
  /** Izin eksplisit tampil sebagai contoh di halaman tema (undefined = tidak). */
  portfolioConsent?: boolean;
  /** Kapan izin diberikan/dicabut terakhir kali. */
  consentAt?: string | null;
}

/** Cuplikan isi undangan untuk riwayat versi (tanpa data tamu). */
export interface InvitationSnapshot {
  content: InvitationContent;
  design: InvitationDesign;
  themeSlug: string;
  sectionOrder: string[];
  sectionVisible: Record<string, boolean>;
}

export type InvitationVersionKind = 'activation' | 'manual' | 'restore';

/** Satu titik riwayat isi undangan (Fase 13C). */
export interface InvitationVersionDTO {
  id: string;
  invitationId: string;
  label: string;
  kind: InvitationVersionKind;
  snapshot: InvitationSnapshot;
  createdAt: string;
}

/** Satu kartu di blok "Dipakai oleh" (hanya kolom aman, tanpa data tamu). */
export interface PortfolioItemDTO {
  slug: string;
  brideName: string;
  groomName: string;
  /** Tanggal acara (YYYY-MM-DD) atau string kosong bila belum diisi. */
  eventDate: string;
}

/** Vendor/reseller (docs/17). DB memakai peran `reseller`; UI menyebut "Vendor". */
export interface VendorDTO {
  id: string;
  businessName: string;
  /** Slug portofolio permanen (tidak bisa diubah setelah dibuat). */
  slug: string;
  logoUrl: string | null;
  instagram: string | null;
  whatsapp: string | null;
  welcomeText: string;
  accentColor: string | null;
  allowClientDesign: boolean;
  /** Level dihitung dari undangan aktif (konfigurasi di lib/vendor/profit). */
  level: string;
  activeInvitations: number;
  rewardPoints: number;
  createdAt: string;
  updatedAt: string;
}

/** Data vendor yang ikut tampil di undangan publik ("Presented by"). */
export interface PublicVendorDTO {
  slug: string;
  businessName: string;
  logoUrl: string | null;
  instagram: string | null;
  whatsapp: string | null;
}

export interface VendorPriceDTO {
  vendorId: string;
  plan: PlanTier;
  sellPrice: number;
  updatedAt: string;
}

/** Undangan untuk publik/tamu (hasil RPC public_invitation). */
export interface PublicInvitationDTO {
  id: string;
  slug: string;
  themeSlug: string;
  plan: PlanTier;
  status: InvitationStatus;
  lang: Lang;
  content: InvitationContent;
  design: InvitationDesign;
  sectionOrder: string[];
  sectionVisible: Record<string, boolean>;
  music: MusicConfig;
  isIndexable: boolean;
  /** Undangan privat: hanya terbuka lewat kode tamu (lihat RPC). */
  isPrivate: boolean;
  /** Vendor pemilik undangan (null = dijual langsung oleh platform). */
  vendor?: PublicVendorDTO | null;
  /** Domain kustom yang sedang dipakai (null = domain platform). */
  customDomain?: string | null;
}

/** Status antrean kirim WhatsApp manual (tanpa gateway). */
export type WaStatus = 'belum' | 'terkirim' | 'tidak_terkirim';

export interface GuestDTO {
  id: string;
  invitationId: string;
  groupId: string | null;
  name: string;
  salutation: string;
  phone: string | null;
  email: string | null;
  code: string;
  /** Token QR check-in hari H (acak 128-bit), terpisah dari `code` di URL. */
  qrToken: string;
  /** Status kirim WhatsApp; `terkirim` tidak boleh dikirim ulang tanpa reset. */
  waStatus: WaStatus;
  waStatusAt: string | null;
  paxLimit: number;
  rsvpStatus: RsvpStatus;
  rsvpPax: number | null;
  contentOverride: ContentOverride;
  /** Kunjungan pertama link personal (null = belum pernah dibuka). */
  openedAt: string | null;
  openCount: number;
}

export type CheckinMethod = 'qr' | 'cari' | 'manual';

export interface CheckinEntryDTO {
  id: string;
  invitationId: string;
  guestId: string;
  guestName: string;
  guestCode: string;
  method: CheckinMethod;
  pax: number;
  arrivalNo: number;
  usherName: string | null;
  createdAt: string;
}

export interface GuestGroupDTO {
  id: string;
  invitationId: string;
  name: string;
  contentOverride: ContentOverride;
}

export interface WishDTO {
  id: string;
  invitationId: string;
  guestId: string | null;
  name: string;
  message: string;
  isApproved: boolean;
  createdAt: string;
}

export interface PlanFeatures {
  gift?: boolean;
  story?: boolean;
  bilingual?: boolean;
  customDomain?: boolean;
  livestream?: boolean;
  coverVideo?: boolean;
  groupVersions?: boolean;
  qrCheckin?: boolean;
  /** Tamu private (hanya tamu terdaftar) — Premium ke atas. */
  privateGuests?: boolean;
}

export interface PlanRecord {
  id: string;
  tier: PlanTier;
  name: string;
  price: number;
  priceBefore: number | null;
  galleryLimit: number;
  /** null = tanpa batas */
  guestLimit: number | null;
  features: PlanFeatures;
  isActive: boolean;
  sortOrder: number;
}

/** Riwayat perubahan paket (Fase 14): siapa mengubah apa, kapan. */
export interface PlanChangeDTO {
  id: string;
  planTier: PlanTier;
  actorId: string;
  actorName: string;
  /** Nilai sebelum dan sesudah, hanya kolom yang berubah. */
  before: Record<string, unknown>;
  after: Record<string, unknown>;
  createdAt: string;
}

/** Log aksi admin (Fase 14): siapa, apa, kapan. */
export interface AdminActionDTO {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  target: string;
  detail: string;
  createdAt: string;
}

export interface ProfileDTO {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  resellerId: string | null;
  /** Akun nonaktif tidak bisa masuk lagi (Fase 14). */
  isActive?: boolean;
}

export interface ThemeRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string[];
  tier: PlanTier;
  badges: string[];
  palette: string[];
  previewImage: string | null;
  isPublished: boolean;
  sortOrder: number;
  /** Keluarga tema (docs/12 §3) — dipakai katalog & admin. */
  family?: string;
  tags?: string[];
  releasedAt?: string | null;
  flexible?: boolean;
  eventTypes?: string[];
  usageCount30d?: number;
}

export interface RepoActor {
  id: string;
  role: UserRole;
}

/* -------------------------------------------------------------------------- */
/* Pembayaran manual (Fase 8A)                                                */
/* -------------------------------------------------------------------------- */

/** 'baru' = aktivasi paket, 'upgrade' = naik paket, 'vendor' = ditutup kuota/poin vendor. */
export type OrderKind = 'baru' | 'upgrade' | 'vendor';

/**
 * Status order manual:
 * - `pending`        order dibuat, bukti transfer belum diunggah
 * - `pending_review` bukti sudah diunggah, menunggu approval admin
 * - `approved`       disetujui admin → undangan aktif (final)
 * - `rejected`       ditolak admin (alasan di `reviewNote`)
 * - `cancelled`      dibatalkan (diganti order lain)
 * Status provider otomatis (Midtrans, Fase 8B) ikut diizinkan oleh database.
 */
export type OrderStatus = 'pending' | 'pending_review' | 'approved' | 'rejected' | 'cancelled';

export interface PaymentProofDTO {
  id: string;
  orderId: string;
  fileUrl: string;
  mime: string;
  size: number;
  uploadedAt: string;
}

export interface OrderDTO {
  id: string;
  invitationId: string;
  /** Slug undangan (memudahkan review admin & riwayat). */
  invitationSlug: string;
  /** Pemilik order (profiles.id) — dipetakan dari kolom `orders.user_id`. */
  ownerId: string;
  kind: OrderKind;
  /** Paket tujuan. */
  tier: PlanTier;
  previousTier: PlanTier | null;
  /** Harga paket tujuan dari tabel `plans`. */
  baseAmount: number;
  /** Nilai paket lama yang diperhitungkan saat upgrade. */
  creditAmount: number;
  adminFee: number;
  /** Total yang harus ditransfer = base − credit + admin_fee. */
  amount: number;
  status: OrderStatus;
  /** Penyedia pembayaran otomatis ('midtrans') bila order dibayar online. */
  provider: string | null;
  /** `order_id` penyedia (unik) untuk mencocokkan notifikasi/webhook. */
  providerRef: string | null;
  /** Waktu pelunasan dari penyedia (null = belum lunas). */
  paidAt: string | null;
  note: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  proofs: PaymentProofDTO[];
}

/** Konfigurasi level vendor (Fase 19) — dapat diubah super admin. */
export interface VendorLevelDTO {
  level: string;
  label: string;
  minActive: number;
  discountPct: number;
}

/** Konfigurasi tier reward poin vendor. */
export interface VendorRewardTierDTO {
  tier: string;
  label: string;
  minMonths: number;
  rewardPct: number;
}

/** Bundel kuota aktivasi yang dibeli vendor. */
export interface VendorQuotaBundleDTO {
  id: string;
  vendorId: string;
  plan: PlanTier;
  qty: number;
  remaining: number;
  amountPaid: number;
  expiresAt: string | null;
  createdAt: string;
}

/** Satu baris mutasi poin vendor (positif = dapat, negatif = dipakai). */
export interface PointLedgerEntryDTO {
  id: string;
  vendorId: string;
  delta: number;
  reason: string;
  orderId: string | null;
  invitationId: string | null;
  note: string;
  actorId: string | null;
  createdAt: string;
}

/** Catatan satu aktivasi undangan oleh vendor (idempoten per undangan). */
export interface VendorActivationDTO {
  id: string;
  vendorId: string;
  invitationId: string;
  orderId: string | null;
  plan: PlanTier;
  basis: number;
  discountPct: number;
  quotaBundleId: string | null;
  pointsUsed: number;
  awardPoints: number;
  levelBefore: string | null;
  levelAfter: string | null;
  createdAt: string;
}

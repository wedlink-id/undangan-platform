import type { DomainStatus } from '@/types/dto';
import type { ViewRow } from '@/lib/invitations/visits';
import type {
  AdminActionDTO,
  PointLedgerEntryDTO,
  VendorActivationDTO,
  VendorLevelDTO,
  VendorQuotaBundleDTO,
  VendorRewardTierDTO,
  CheckinEntryDTO,
  CheckinMethod,
  GuestDTO,
  InvitationDTO,
  InvitationVersionDTO,
  InvitationVersionKind,
  Lang,
  OrderDTO,
  OrderKind,
  PortfolioItemDTO,
  PlanChangeDTO,
  PlanRecord,
  PlanTier,
  ProfileDTO,
  PublicInvitationDTO,
  PublicVendorDTO,
  VendorDTO,
  VendorPriceDTO,
  RepoActor,
  RsvpStatus,
  ThemeRecord,
  UserRole,
  WaStatus,
  WishDTO,
} from '@/types/dto';
import type { InvitationContent } from '@/types/section-data';
import type { InvitationDesign } from '@/types/dto';
import type { MusicConfig } from '@/types/dto';
import type { ContentOverride } from '@/types/section-data';
import type { GuestGroupDTO } from '@/types/dto';

/**
 * Lapisan repository — satu-satunya pintu data untuk UI.
 * - Implementasi `mock` dipakai sekarang (schema-first, tanpa kunci Supabase).
 * - Implementasi `supabase` menyusul tanpa mengubah komponen.
 * Semua method yang menyentuh data privat menerima `RepoActor` untuk
 * menegakkan batas tenant juga di mode mock (bukan hanya mengandalkan RLS).
 */

export interface NewInvitationInput {
  slug: string;
  themeSlug: string;
  plan: PlanTier;
  lang: Lang;
  ownerId: string;
  content: InvitationContent;
}

export interface NewGuestInput {
  invitationId: string;
  name: string;
  salutation?: string;
  phone?: string | null;
  email?: string | null;
  groupId?: string | null;
  paxLimit?: number;
  code?: string;
}

export interface SubmitRsvpInput {
  invitationId: string;
  code: string;
  status: Exclude<RsvpStatus, 'pending'>;
  pax: number;
  note?: string | null;
}

export interface SubmitWishInput {
  invitationId: string;
  name: string;
  message: string;
  guestCode?: string | null;
}

/**
 * Hasil simpan konten (autosave dashboard).
 * - `conflict` terjadi bila `updated_at` di database berbeda dari versi yang
 *   sedang diedit (mis. tab lain menyimpan lebih dulu).
 */
export type ContentSaveResult =
  | { ok: true; updatedAt: string }
  | { ok: false; code: 'conflict'; current: InvitationDTO }
  | { ok: false; code: 'forbidden' | 'not_found' };
export type DesignSaveResult =
  | { ok: true; updatedAt: string }
  | { ok: false; code: 'conflict'; current: InvitationDTO }
  | { ok: false; code: 'forbidden' | 'not_found' };

/** Patch pengaturan undangan (dipakai halaman Pengaturan). */
export interface InvitationSettingsPatch {
  slug?: string;
  lang?: Lang;
  isIndexable?: boolean;
  music?: MusicConfig;
}

export type SettingsSaveResult =
  | { ok: true; updatedAt: string }
  | { ok: false; code: 'duplicate_slug' | 'forbidden' | 'not_found' };

export interface InvitationRepository {
  list(actor: RepoActor): Promise<InvitationDTO[]>;
  get(actor: RepoActor, id: string): Promise<InvitationDTO | null>;
  getBySlug(actor: RepoActor, slug: string): Promise<InvitationDTO | null>;
  create(actor: RepoActor, input: NewInvitationInput): Promise<InvitationDTO>;
  updateTheme(actor: RepoActor, id: string, themeSlug: string): Promise<boolean>;
  /** Simpan slug/bahasa/privasi/musik (validasi unik slug di lapisan ini). */
  updateSettings(
    actor: RepoActor,
    id: string,
    patch: InvitationSettingsPatch,
  ): Promise<SettingsSaveResult>;
  /** Duplikat undangan (konten, desain, urutan) dengan slug baru. */
  duplicate(actor: RepoActor, id: string, slug: string): Promise<InvitationDTO>;
  updateContent(actor: RepoActor, id: string, content: InvitationContent): Promise<boolean>;
  /** Simpan konten dengan penanganan konflik berbasis `updatedAt` (autosave). */
  saveContent(
    actor: RepoActor,
    id: string,
    content: InvitationContent,
    expectedUpdatedAt?: string | null,
  ): Promise<ContentSaveResult>;
  /** Simpan token desain (warna/font/background) dengan penanganan konflik. */
  updateDesign(
    actor: RepoActor,
    id: string,
    design: InvitationDesign,
    expectedUpdatedAt?: string | null,
  ): Promise<DesignSaveResult>;
  /** Cek ketersediaan slug (dipakai form buat undangan & pengaturan). */
  isSlugAvailable(slug: string): Promise<boolean>;
  /**
   * Portofolio publik satu tema: hanya undangan aktif DAN berizin eksplisit
   * (keputusan §5.4 no. 4). Mengembalikan kolom aman saja.
   */
  listPortfolioByTheme(themeSlug: string, limit?: number): Promise<PortfolioItemDTO[]>;
  /** Pemilik menyalakan/mematikan izin portofolio. */
  setPortfolioConsent(actor: RepoActor, id: string, consent: boolean): Promise<boolean>;
  updateSections(
    actor: RepoActor,
    id: string,
    sections: { sectionOrder: string[]; sectionVisible: Record<string, boolean> },
  ): Promise<boolean>;
  remove(actor: RepoActor, id: string): Promise<boolean>;
  /** Admin: pindahkan kepemilikan undangan ke akun lain. */
  transferOwner(actor: RepoActor, id: string, ownerId: string): Promise<boolean>;
  /**
   * Hash PIN usher satu undangan (dipakai action server saat usher masuk tanpa
   * akun). Tidak pernah dikirim ke klien, hanya diperiksa di server.
   */
  getUsherPinHash(invitationId: string): Promise<string | null>;
  /** Pemilik: atur PIN usher (`null` = hapus PIN, check-in kembali butuh login). */
  setUsherPin(actor: RepoActor, id: string, hash: string | null): Promise<boolean>;
  /**
   * Publik: padanan RPC `public_invitation(slug, code)`. Hanya status trial/active.
   * Undangan privat mengembalikan null bila kode tamu tidak valid.
   */
  getPublic(slug: string, code?: string | null): Promise<PublicInvitationDTO | null>;
  /** Status privasi tanpa membocorkan isi (dipakai halaman netral). */
  getPublicState(slug: string): Promise<PublicPrivacyState>;
  /** Pemilik: nyalakan/matikan tamu private. */
  setPrivate(actor: RepoActor, id: string, isPrivate: boolean): Promise<boolean>;
  /**
   * Publik: slug undangan untuk sebuah host domain kustom (Fase 18). Hanya
   * domain berstatus verified/active dan undangan trial/active.
   */
  getSlugByDomain(host: string): Promise<string | null>;
  /** Publik: domain kustom aktif untuk sebuah slug (canonical/OG). */
  getPublicDomain(slug: string): Promise<string | null>;
  /** Pemilik: simpan/ubah/hapus domain kustom beserta statusnya. */
  setDomain(
    actor: RepoActor,
    id: string,
    domain: { host: string | null; status: DomainStatus; error?: string | null },
  ): Promise<boolean>;
  /**
   * Hapus draf milik akun belum-terverifikasi yang lebih tua dari `before`.
   * Dipakai cron pembersihan; undangan trial/aktif tidak pernah ikut terhapus.
   */
  purgeStaleDrafts(before: Date): Promise<StaleDraftPurgeResult>;
}

export interface PublicPrivacyState {
  /** Slug dikenali dan statusnya trial/active. */
  found: boolean;
  /** Undangan privat: tanpa kode tamu isinya tidak boleh dikirim. */
  isPrivate: boolean;
}

export interface StaleDraftPurgeResult {
  /** Jumlah draf yang benar-benar dihapus. */
  deleted: number;
  /** Slug yang dihapus, untuk log — bukan data pribadi. */
  slugs: string[];
}

export interface GuestUpdateInput {
  name?: string;
  salutation?: string;
  phone?: string | null;
  email?: string | null;
  groupId?: string | null;
  paxLimit?: number;
}

export interface GuestGroupRepository {
  listGroups(actor: RepoActor, invitationId: string): Promise<GuestGroupDTO[]>;
  createGroup(
    actor: RepoActor,
    input: { invitationId: string; name: string; contentOverride?: ContentOverride },
  ): Promise<GuestGroupDTO>;
  updateGroup(
    actor: RepoActor,
    groupId: string,
    patch: { name?: string; contentOverride?: ContentOverride },
  ): Promise<boolean>;
  removeGroup(actor: RepoActor, groupId: string): Promise<boolean>;
}

export interface GuestRepository {
  list(actor: RepoActor, invitationId: string): Promise<GuestDTO[]>;
  count(invitationId: string): Promise<number>;
  add(actor: RepoActor, input: NewGuestInput): Promise<GuestDTO>;
  /** Tambah banyak tamu sekaligus (impor). Gagal total bila ada kode/duplikat. */
  addMany(actor: RepoActor, inputs: NewGuestInput[]): Promise<GuestDTO[]>;
  update(actor: RepoActor, guestId: string, patch: GuestUpdateInput): Promise<GuestDTO>;
  /** Buat ulang kode tamu: acak 8 karakter atau slug nama (paket Luxury). */
  regenerateCodes(
    actor: RepoActor,
    invitationId: string,
    opts: { guestIds?: string[]; useNameSlug: boolean },
  ): Promise<number>;
  remove(actor: RepoActor, guestId: string): Promise<boolean>;
  /**
   * Tandai status kirim WhatsApp satu tamu. `terkirim` ditolak bila tamu sudah
   * `terkirim` (mencegah kirim ganda); reset lewat `tidak_terkirim`.
   */
  setWaStatus(actor: RepoActor, guestId: string, status: WaStatus): Promise<GuestDTO>;
  /** Publik: padanan RPC `get_guest_by_code`. */
  getByCode(invitationId: string, code: string): Promise<GuestDTO | null>;
  /** Publik: padanan RPC `submit_rsvp`. `null` = kode tidak ditemukan. */
  submitRsvp(input: SubmitRsvpInput): Promise<GuestDTO | null>;
  /** Publik: catat kunjungan (non-blocking). */
  trackOpen(slug: string, code?: string): Promise<void>;
  /** Kunjungan terakhir (untuk grafik 7/30 hari di Dasbor). */
  listViews(actor: RepoActor, invitationId: string, days: number): Promise<ViewRow[]>;
}

export type CheckinRecordResult =
  | { ok: true; entry: CheckinEntryDTO; alreadyCheckedIn: boolean }
  | {
      ok: false;
      code: 'not_found' | 'sudah-checkin' | 'pax-tidak-valid' | 'token-tidak-valid';
      message: string;
    };

export interface CheckinSummary {
  guests: number;
  checkedIn: number;
  totalPax: number;
}

export interface CheckinRepository {
  /** Kehadiran satu undangan, urut nomor kedatangan. */
  list(actor: RepoActor, invitationId: string): Promise<CheckinEntryDTO[]>;
  /** Cari tamu dari token QR (hanya dalam undangan ini). */
  findByQrToken(actor: RepoActor, invitationId: string, token: string): Promise<GuestDTO | null>;
  /** Catat kehadiran. Idempoten: tamu yang sudah hadir tidak dicatat dua kali. */
  record(
    actor: RepoActor,
    input: {
      invitationId: string;
      guestId?: string;
      qrToken?: string;
      method: CheckinMethod;
      pax?: number;
      usherName?: string | null;
    },
  ): Promise<CheckinRecordResult>;
  summary(actor: RepoActor, invitationId: string): Promise<CheckinSummary>;
}

export interface WishPage {
  items: WishDTO[];
  nextCursor: string | null;
}

export interface WishRepository {
  /** Publik: hanya ucapan disetujui, terbaru dulu, cursor = createdAt item terakhir. */
  listApprovedPage(
    invitationId: string,
    opts?: { limit?: number; cursor?: string | null },
  ): Promise<WishPage>;
  listAll(actor: RepoActor, invitationId: string): Promise<WishDTO[]>;
  /** Publik: padanan RPC `submit_wish`. */
  create(input: SubmitWishInput): Promise<WishDTO>;
  moderate(actor: RepoActor, wishId: string, isApproved: boolean): Promise<boolean>;
}

export interface PlanUpdateInput {
  price?: number;
  priceBefore?: number | null;
  guestLimit?: number | null;
  galleryLimit?: number;
  features?: Record<string, boolean>;
  isActive?: boolean;
}

export interface PlanRepository {
  listActive(): Promise<PlanRecord[]>;
  /** Admin: semua paket termasuk yang nonaktif. */
  listAll(actor: RepoActor): Promise<PlanRecord[]>;
  get(tier: PlanTier): Promise<PlanRecord | null>;
  update(actor: RepoActor, tier: PlanTier, patch: PlanUpdateInput): Promise<PlanRecord | null>;
  /** Riwayat perubahan paket (terbaru lebih dulu). */
  listChanges(actor: RepoActor, limit?: number): Promise<PlanChangeDTO[]>;
}

/* -------------------------------------------------------------------------- */
/* Order & pembayaran manual (Fase 8A)                                        */
/* -------------------------------------------------------------------------- */

export interface NewOrderInput {
  invitationId: string;
  /** Pemilik undangan (profiles.id) — dipetakan ke kolom `orders.user_id`. */
  ownerId: string;
  tier: PlanTier;
  kind: OrderKind;
  previousTier: PlanTier | null;
  baseAmount: number;
  creditAmount: number;
  adminFee: number;
  amount: number;
  note?: string | null;
}

export type SubmitProofResult =
  { ok: true; order: OrderDTO } | { ok: false; code: 'forbidden' | 'not_found' | 'invalid_state' };

export type OrderReviewResult =
  | { ok: true; status: 'approved' | 'rejected'; alreadyApplied: boolean }
  | { ok: false; code: 'forbidden' | 'not_found' | 'invalid_state' };

export interface OrderRepository {
  /** Riwayat order satu undangan (pemilik/reseller induk/admin). */
  listForInvitation(actor: RepoActor, invitationId: string): Promise<OrderDTO[]>;
  /** Antrean review admin (super_admin melihat semua, peran lain ditolak). */
  listForReview(actor: RepoActor): Promise<OrderDTO[]>;
  get(actor: RepoActor, orderId: string): Promise<OrderDTO | null>;
  /** Buat order baru; order terbuka sebelumnya otomatis dibatalkan. */
  create(actor: RepoActor, input: NewOrderInput): Promise<OrderDTO>;
  submitProof(
    actor: RepoActor,
    input: { orderId: string; fileUrl: string; mime: string; size: number },
  ): Promise<SubmitProofResult>;
  /**
   * Aktivasi yang sudah tertutup penuh oleh kuota/poin vendor: order tercatat
   * lunas (nominal 0) dan undangan langsung aktif. Tanpa jalur pembayaran.
   */
  completeIncluded(
    actor: RepoActor,
    input: { invitationId: string; ownerId: string; tier: PlanTier; note?: string | null },
  ): Promise<OrderDTO>;
  /** Setujui/tolak order (admin). Idempoten: aksi ulang tidak berefek ganda. */
  review(
    actor: RepoActor,
    orderId: string,
    decision: { action: 'approve' | 'reject'; note?: string | null },
  ): Promise<OrderReviewResult>;
  /**
   * Cari order dari `order_id` penyedia (webhook Midtrans). Tanpa aktor karena
   * dipanggil dari route server yang memverifikasi tanda tangan, bukan sesi.
   */
  findByProviderRef(providerRef: string): Promise<OrderDTO | null>;
  /** Catat referensi transaksi penyedia saat transaksi Snap dibuat. */
  attachProviderRef(
    actor: RepoActor,
    orderId: string,
    ref: { provider: string; providerRef: string },
  ): Promise<boolean>;
  /**
   * Terapkan hasil notifikasi penyedia. Idempoten: notifikasi yang sama dua kali
   * tidak mengaktifkan dua kali. Aktor = sistem (`super_admin` tidak dipakai).
   */
  settleFromProvider(input: ProviderSettlement): Promise<ProviderSettlementResult>;
}

export interface ProviderSettlement {
  providerRef: string;
  outcome: 'approved' | 'rejected';
  providerStatus: string;
  paidAt?: string | null;
}

export type ProviderSettlementResult =
  | { ok: true; orderId: string; invitationId: string; alreadyApplied: boolean }
  | { ok: false; code: 'not_found' | 'invalid_state' };

export interface ProfileRepository {
  get(id: string): Promise<ProfileDTO | null>;
  listByReseller(resellerId: string): Promise<ProfileDTO[]>;
  /** Pastikan profil ada setelah pendaftaran (Supabase: trigger juga mengisi). */
  ensureProfile(record: {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
    resellerId?: string | null;
  }): Promise<void>;
  /** Admin: semua akun. */
  listAll(actor: RepoActor): Promise<ProfileDTO[]>;
  /** Admin: nonaktifkan / aktifkan akun. `super_admin` tidak bisa dinonaktifkan. */
  setActive(actor: RepoActor, profileId: string, isActive: boolean): Promise<boolean>;
}

export interface ThemeUpdateInput {
  isPublished?: boolean;
  tier?: PlanTier;
  sortOrder?: number;
  badges?: string[];
  /** Statistik pemakaian manual (dipakai bila job harian belum berjalan). */
  usageCount30d?: number;
}

export interface ThemeRepository {
  listPublished(): Promise<ThemeRecord[]>;
  get(slug: string): Promise<ThemeRecord | null>;
  /** Admin: semua tema termasuk yang belum terbit. */
  listAll(actor: RepoActor): Promise<ThemeRecord[]>;
  update(actor: RepoActor, slug: string, patch: ThemeUpdateInput): Promise<ThemeRecord | null>;
}

export interface ModerationRepository {
  /** Daftar kata terlarang (dibaca untuk filter ucapan). */
  listWords(): Promise<string[]>;
  addWord(actor: RepoActor, word: string): Promise<boolean>;
  /** Impor banyak kata sekaligus; mengembalikan jumlah kata baru. */
  addWords(actor: RepoActor, words: string[]): Promise<number>;
  removeWord(actor: RepoActor, word: string): Promise<boolean>;
}

export interface AdminActionInput {
  action: string;
  target: string;
  detail?: string;
}

export interface AdminActionRepository {
  log(actor: RepoActor, input: AdminActionInput): Promise<void>;
  list(actor: RepoActor, limit?: number): Promise<AdminActionDTO[]>;
}

export interface VendorUpsertInput {
  businessName: string;
  slug: string;
  logoUrl?: string | null;
  instagram?: string | null;
  whatsapp?: string | null;
  welcomeText?: string;
  accentColor?: string | null;
  allowClientDesign?: boolean;
}

export interface VendorProfilePatch {
  businessName?: string;
  logoUrl?: string | null;
  instagram?: string | null;
  whatsapp?: string | null;
  welcomeText?: string;
  accentColor?: string | null;
  allowClientDesign?: boolean;
}

export interface VendorRepository {
  /** Vendor milik akun (reseller). */
  getOwn(actor: RepoActor): Promise<VendorDTO | null>;
  getById(id: string): Promise<VendorDTO | null>;
  getBySlug(slug: string): Promise<VendorDTO | null>;
  /** Dipakai halaman publik undangan; hanya kolom yang aman. */
  getPublicByInvitation(invitationId: string): Promise<PublicVendorDTO | null>;
  create(actor: RepoActor, input: VendorUpsertInput): Promise<VendorDTO>;
  update(actor: RepoActor, patch: VendorProfilePatch): Promise<VendorDTO | null>;
  /** Harga jual per paket milik vendor ini. */
  listPrices(actor: RepoActor): Promise<VendorPriceDTO[]>;
  setPrice(actor: RepoActor, plan: PlanTier, sellPrice: number): Promise<VendorPriceDTO>;
  isSlugAvailable(slug: string): Promise<boolean>;

  /* --- program vendor (Fase 19) ------------------------------------------ */
  /** Konfigurasi level (dapat diubah super admin). */
  getLevels(): Promise<VendorLevelDTO[]>;
  setLevels(actor: RepoActor, rows: VendorLevelDTO[]): Promise<VendorLevelDTO[]>;
  /** Konfigurasi tier reward poin. */
  getRewardTiers(): Promise<VendorRewardTierDTO[]>;
  setRewardTiers(actor: RepoActor, rows: VendorRewardTierDTO[]): Promise<VendorRewardTierDTO[]>;
  /** Bundel kuota milik vendor (yang kedaluwarsa disaring saat pemakaian). */
  listBundles(actor: RepoActor): Promise<VendorQuotaBundleDTO[]>;
  /**
   * Terbitkan bundel kuota (pembelian yang sudah dikonfirmasi). Vendor hanya
   * untuk dirinya sendiri; super admin boleh menyebut `vendorId` tujuan.
   */
  buyBundle(
    actor: RepoActor,
    input: {
      plan: PlanTier;
      qty: number;
      amountPaid: number;
      expiresAt: string | null;
      vendorId?: string;
    },
  ): Promise<VendorQuotaBundleDTO>;
  /** Kurangi kuota satu bundel; false bila sisa/kedaluwarsa tidak memenuhi. */
  consumeBundle(actor: RepoActor, bundleId: string, qty?: number): Promise<boolean>;
  /** Riwayat poin terbaru lebih dulu. */
  listPoints(actor: RepoActor, limit?: number): Promise<PointLedgerEntryDTO[]>;
  /** Saldo poin vendor (jumlah ledger, tidak pernah negatif). */
  pointsBalance(actor: RepoActor): Promise<number>;
  /**
   * Catat mutasi poin. Idempoten: kombinasi (vendor, undangan, alasan) atau
   * (vendor, order, alasan) yang sudah ada mengembalikan null, bukan dobel.
   * Saldo tidak boleh negatif (ditolak).
   */
  addPoints(
    actor: RepoActor,
    input: {
      delta: number;
      reason: string;
      orderId?: string | null;
      invitationId?: string | null;
      note?: string;
    },
  ): Promise<PointLedgerEntryDTO | null>;
  /** Catatan aktivasi vendor; satu undangan hanya sekali (idempoten). */
  recordActivation(
    actor: RepoActor,
    input: {
      invitationId: string;
      orderId?: string | null;
      plan: PlanTier;
      basis: number;
      discountPct: number;
      quotaBundleId?: string | null;
      pointsUsed: number;
      awardPoints: number;
      levelBefore?: string | null;
      levelAfter?: string | null;
    },
  ): Promise<{ alreadyApplied: boolean; activation: VendorActivationDTO | null }>;
  getActivation(actor: RepoActor, invitationId: string): Promise<VendorActivationDTO | null>;
}

export interface InvitationVersionRepository {
  /** Riwayat versi terbaru lebih dulu (maks 50). */
  list(actor: RepoActor, invitationId: string): Promise<InvitationVersionDTO[]>;
  /** Simpan cuplikan isi undangan saat ini sebagai versi baru. */
  create(
    actor: RepoActor,
    invitationId: string,
    input: { label?: string; kind?: InvitationVersionKind },
  ): Promise<InvitationVersionDTO>;
  /** Buat versi "Saat aktif" sekali saja bila belum ada (dipanggil saat aktivasi). */
  ensureActivationVersion(actor: RepoActor, invitationId: string): Promise<void>;
  /** Pulihkan isi undangan dari versi; versi "sebelum dipulihkan" ikut disimpan. */
  restore(actor: RepoActor, versionId: string): Promise<InvitationDTO>;
}

export interface Repositories {
  invitations: InvitationRepository;
  versions: InvitationVersionRepository;
  guests: GuestRepository;
  wishes: WishRepository;
  guestGroups: GuestGroupRepository;
  moderation: ModerationRepository;
  plans: PlanRepository;
  profiles: ProfileRepository;
  themes: ThemeRepository;
  orders: OrderRepository;
  checkin: CheckinRepository;
  adminActions: AdminActionRepository;
  vendors: VendorRepository;
}

export interface AuthUserRecord {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  resellerId: string | null;
}

/** Error bertipe untuk kegagalan yang bisa ditampilkan ke pengguna. */
export class RepositoryError extends Error {
  constructor(
    message: string,
    readonly code:
      | 'not_found'
      | 'forbidden'
      | 'duplicate'
      | 'invalid'
      | 'limit_reached'
      | 'blocked_word'
      | 'unauthenticated'
      | 'unknown',
  ) {
    super(message);
    this.name = 'RepositoryError';
  }
}

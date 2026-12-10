import type { ComponentType } from 'react';
import type { GuestDTO, InvitationDTO, Lang, PlanTier, PublicVendorDTO } from '@/types/dto';
import type { SectionDataMap, SectionKey } from '@/types/section-data';
import type { ThemeOptionDef } from '@/themes/_core/options';

export type { SectionKey };

/** Bagian undangan yang dibutuhkan section (dipenuhi InvitationDTO & PublicInvitationDTO). */
export type InvitationView = Pick<
  InvitationDTO,
  | 'id'
  | 'slug'
  | 'themeSlug'
  | 'plan'
  | 'lang'
  | 'content'
  | 'design'
  | 'sectionOrder'
  | 'sectionVisible'
  | 'music'
> & {
  /** Vendor pembuat undangan (docs/17 §2) — tampil sebagai "Presented by". */
  vendor?: PublicVendorDTO | null;
};

export type ThemeCategory =
  | 'adat'
  | 'islami'
  | 'floral'
  | 'minimalis'
  | 'luxury'
  | 'vintage'
  | 'game'
  | 'korean'
  | 'rustic'
  | 'modern';

export type ThemeOpening =
  'door' | 'envelope' | 'curtain' | 'book' | 'gate' | 'scroll' | 'character-select' | 'fade';

export type MotionIntensity = 'low' | 'medium' | 'high';

/** Jenis acara (docs/12 §3). Tema boleh dipakai di lebih dari satu jenis acara. */
export type ThemeEventType = 'pernikahan' | 'ulang-tahun' | 'khitan' | 'aqiqah' | 'lainnya';

export interface ThemeTokens {
  colors: Record<'bg' | 'surface' | 'primary' | 'accent' | 'text' | 'muted', string>;
  fonts: { display: string; body: string; script?: string };
  radius: string;
  motion: { intensity: MotionIntensity; ease: string };
}

/**
 * Varian warna satu keluarga tema (docs/12 §3) — data JSON, bukan kode baru.
 * `tokens` penuh supaya varian bisa mengubah font/radius juga, bukan hanya warna.
 */
export interface ThemeColorway {
  id: string;
  name: string;
  /** 2–4 warna untuk titik pilihan di katalog & dashboard. */
  swatches: string[];
  tokens: ThemeTokens;
}

/** Mockup kartu 3 HP per varian (docs/12 §5). */
export interface ThemeMockup {
  colorwayId: string;
  images: string[];
}

/** Preset tata letak yang didukung satu section (contoh: hero: ['hero-full', …]). */
export type SectionLayoutOptions = Partial<Record<SectionKey, string[]>>;

/** Pilihan tata letak aktif per section (disimpan di `invitations.design.layouts`). */
export type SectionLayoutMap = Partial<Record<SectionKey, string>>;

export interface ThemeManifest {
  slug: string;
  name: string;
  description: string;
  category: ThemeCategory[];
  tier: PlanTier;
  badges?: ('baru' | 'populer' | '3d')[];
  palette: string[];
  supports: SectionKey[];
  defaultTokens: ThemeTokens;
  previewImage: string;
  demoVideo?: string;
  opening: ThemeOpening;
  /** Bottom nav boleh dimatikan per tema (docs/05). Default true. */
  showBottomNav?: boolean;
  /**
   * Opsi tampilan yang didukung tema ini (Fase 25C, docs/21 §2).
   * Tema hanya menampilkan opsi yang dideklarasikan di sini.
   */
  options?: ThemeOptionDef[];

  /* --- Keluarga tema & varian (docs/12 §3, Fase 9) ---------------------- */
  /** Keluarga tema: satu kode + aset, banyak template lewat varian & tata letak. */
  family: string;
  /** Varian warna. Varian pertama adalah default bila design.colorwayId kosong. */
  colorways?: ThemeColorway[];
  /** Daftar id preset tata letak yang didukung tiap section. */
  layouts?: SectionLayoutOptions;
  /** Tag pencarian katalog (gaya, warna dominan, suasana). */
  tags?: string[];
  /** Tanggal rilis (ISO) — dipakai baris "Baru rilis" 30 hari. */
  releasedAt?: string;
  /** True bila varian & tata letak boleh diganti pemilik dari dashboard. */
  flexible?: boolean;
  eventTypes?: ThemeEventType[];
  mockups?: ThemeMockup[];
  /**
   * Atribut pembeda antar keluarga (docs/19 §B). Diverifikasi `pnpm themes:check`:
   * dua keluarga gagal bila sama di ≥3 dari 5 atribut (opening, font, ornamen,
   * gerak, tata letak default).
   */
  ornamentKind?: string;
  motionSignature?: string;
}

/**
 * Aksi cover yang disediakan ThemeRenderer (buka undangan, status animasi,
 * nama tamu untuk sapaan). Opsional; hanya cover yang memakainya.
 */
export interface CoverActions {
  onOpen: () => void;
  isOpening: boolean;
  isOpened: boolean;
  guestName: string;
  guestSalutation: string;
  /** Opsi "tampilkan nama tamu" (Fase 25C); `false` menyembunyikan blok sapaan. */
  showGuestName?: boolean;
}

/** K = key section; `data` bertipe tepat sesuai K. Tidak ada `any`. */
export interface SectionProps<K extends SectionKey = SectionKey> {
  section: K;
  data: SectionDataMap[K];
  invitation: InvitationView | null;
  guest?: GuestDTO;
  tokens: ThemeTokens;
  isPreview: boolean;
  lang: Lang;
  coverActions?: CoverActions;
  /** Preset tata letak aktif untuk section ini (docs/12 §3, Fase 9). */
  layout?: string;
}

export type SectionComponent<K extends SectionKey> = ComponentType<SectionProps<K>>;

export type ThemeSections = Partial<{ [K in SectionKey]: SectionComponent<K> }>;

export interface OpeningProps {
  /** Sedang berjalan? Di-set true oleh cover saat tombol ditekan. */
  isPlaying: boolean;
  /** Durasi total animasi (ms) — dipakai renderer untuk mengganti layer. */
  durationMs: number;
}

export interface ThemeModule {
  manifest: ThemeManifest;
  tokens: ThemeTokens;
  sections: ThemeSections;
  /** Layer animasi pembuka khas tema (dipakai cover tema tersebut). */
  Opening?: ComponentType<OpeningProps>;
  /** Ornamen latar statis/bergerak (opsional, di-lazy bersama tema). */
  Decor?: ComponentType<{ tokens: ThemeTokens }>;
}

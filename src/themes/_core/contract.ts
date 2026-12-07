import type { ComponentType } from 'react';
import type { GuestDTO, InvitationDTO, Lang, PlanTier } from '@/types/dto';
import type { SectionDataMap, SectionKey } from '@/types/section-data';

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
>;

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

export interface ThemeTokens {
  colors: Record<'bg' | 'surface' | 'primary' | 'accent' | 'text' | 'muted', string>;
  fonts: { display: string; body: string; script?: string };
  radius: string;
  motion: { intensity: MotionIntensity; ease: string };
}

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

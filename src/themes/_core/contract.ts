import type { ComponentType } from 'react';
import type { GuestDTO, InvitationDTO, Lang, PlanTier } from '@/types/dto';
import type { SectionDataMap, SectionKey } from '@/types/section-data';

export type { SectionKey };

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

export interface ThemeTokens {
  colors: Record<'bg' | 'surface' | 'primary' | 'accent' | 'text' | 'muted', string>;
  fonts: { display: string; body: string; script?: string };
  radius: string;
  motion: { intensity: 'low' | 'medium' | 'high'; ease: string };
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
}

/** K = key section; `data` bertipe tepat sesuai K. Tidak ada `any`, tanpa pengecualian. */
export interface SectionProps<K extends SectionKey = SectionKey> {
  section: K;
  data: SectionDataMap[K];
  invitation: InvitationDTO | null;
  guest?: GuestDTO;
  tokens: ThemeTokens;
  isPreview: boolean;
  lang: Lang;
}

export type SectionComponent<K extends SectionKey> = ComponentType<SectionProps<K>>;

export type ThemeSections = Partial<{ [K in SectionKey]: SectionComponent<K> }>;

export interface ThemeModule {
  manifest: ThemeManifest;
  sections: ThemeSections;
}

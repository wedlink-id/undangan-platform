import type { ContentOverride, InvitationContent } from '@/types/section-data';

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
}

export interface MusicConfig {
  url?: string;
  title?: string;
  muted?: boolean;
}

/** Undangan untuk pemilik (dashboard). */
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
  trialEndsAt: string | null;
  activatedAt: string | null;
  createdAt: string;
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
}

export interface GuestDTO {
  id: string;
  invitationId: string;
  groupId: string | null;
  name: string;
  salutation: string;
  phone: string | null;
  email: string | null;
  code: string;
  paxLimit: number;
  rsvpStatus: RsvpStatus;
  rsvpPax: number | null;
  contentOverride: ContentOverride;
  /** Kunjungan pertama link personal (null = belum pernah dibuka). */
  openedAt: string | null;
  openCount: number;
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

export interface ProfileDTO {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  resellerId: string | null;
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
}

export interface RepoActor {
  id: string;
  role: UserRole;
}

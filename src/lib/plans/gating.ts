import type { PlanFeatures, PlanTier } from '@/types/dto';
import type { SectionKey } from '@/types/section-data';
import type { InvitationContent } from '@/types/section-data';

/**
 * Gating fitur per paket (docs/01 §2, docs/09 Fase 5). Dipakai di tiga tempat:
 * 1. UI (ikon kunci + CTA upgrade),
 * 2. server action autosave (tolak data fitur terkunci),
 * 3. server action section (tolak menampilkan section terkunci).
 */

export type GatedFeature = keyof PlanFeatures;

/** Section yang membutuhkan fitur tertentu. */
export const SECTION_FEATURE: Partial<Record<SectionKey, GatedFeature>> = {
  story: 'story',
  gift: 'gift',
  livestream: 'livestream',
  video: 'coverVideo',
};

export const FEATURE_LABEL: Record<GatedFeature, string> = {
  story: 'Love story',
  gift: 'Amplop digital',
  bilingual: 'Bahasa Inggris',
  customDomain: 'Domain sendiri',
  livestream: 'Live streaming',
  coverVideo: 'Video cover',
  groupVersions: 'Versi per kelompok tamu',
  qrCheckin: 'Buku tamu QR',
  privateGuests: 'Tamu private',
};

/** Section yang terkunci untuk paket ini. */
export function lockedSections(features: PlanFeatures): SectionKey[] {
  return (Object.entries(SECTION_FEATURE) as Array<[SectionKey, GatedFeature]>)
    .filter(([, feature]) => features[feature] !== true)
    .map(([section]) => section);
}

export function isSectionLocked(section: SectionKey, features: PlanFeatures): boolean {
  const feature = SECTION_FEATURE[section];
  return feature ? features[feature] !== true : false;
}

export function canUseBilingual(features: PlanFeatures): boolean {
  return features.bilingual === true;
}

export interface SanitizeResult {
  content: InvitationContent;
  stripped: SectionKey[];
}

/**
 * Buang data section yang fiturnya tidak aktif di paket, sekaligus membuang
 * section dari urutan tampil. Mencegah bypass gating lewat DevTools/API.
 */
export function sanitizeContentForPlan(
  content: InvitationContent,
  features: PlanFeatures,
): SanitizeResult {
  const stripped: SectionKey[] = [];
  const next: InvitationContent = structuredClone(content);

  // Field Inggris hanya untuk paket bilingual (Eksklusif+). Paket lain disimpan
  // tanpa field EN supaya tidak bisa ditembus lewat API/DevTools.
  if (features.bilingual !== true) {
    next.quote.textEn = '';
    next.quote.sourceEn = '';
    next.couple.groom.nameEn = '';
    next.couple.groom.fullEn = '';
    next.couple.bride.nameEn = '';
    next.couple.bride.fullEn = '';
    next.events = next.events.map((event) => ({
      ...event,
      titleEn: '',
      venueEn: '',
      addressEn: '',
    }));
    next.story = next.story.map((item) => ({ ...item, titleEn: '', textEn: '' }));
    next.closing.textEn = '';
  }

  if (features.story !== true && next.story.length > 0) {
    next.story = [];
    stripped.push('story');
  }
  if (features.gift !== true) {
    const hasGift =
      next.gift.banks.length > 0 ||
      next.gift.ewallets.length > 0 ||
      Boolean(next.gift.qrisImage) ||
      Boolean(next.gift.address);
    if (hasGift) {
      next.gift = {
        ...next.gift,
        banks: [],
        ewallets: [],
        qrisImage: '',
        address: '',
        addressName: '',
        addressPhone: '',
      };
      stripped.push('gift');
    }
  }
  if (features.coverVideo !== true && next.video.url) {
    next.video = { ...next.video, url: '' };
    stripped.push('video');
  }
  if (features.livestream !== true && next.livestream.url) {
    next.livestream = { ...next.livestream, url: '' };
    stripped.push('livestream');
  }

  return { content: next, stripped };
}

/** Paksa section terkunci tetap tersembunyi pada urutan/visibilitas. */
export function sanitizeSectionVisibility(
  visible: Record<string, boolean>,
  features: PlanFeatures,
): Record<string, boolean> {
  const next = { ...visible };
  for (const section of lockedSections(features)) {
    next[section] = false;
  }
  return next;
}

/** Paket minimum yang boleh memakai tema dengan tier tertentu. */
const TIER_ORDER: Record<PlanTier, number> = {
  basic: 0,
  premium: 1,
  eksklusif: 2,
  luxury: 3,
};

export function themeAllowedForPlan(themeTier: PlanTier, plan: PlanTier): boolean {
  return TIER_ORDER[plan] >= TIER_ORDER[themeTier];
}

export function planLabel(tier: PlanTier): string {
  return { basic: 'Basic', premium: 'Premium', eksklusif: 'Eksklusif', luxury: 'Luxury' }[tier];
}

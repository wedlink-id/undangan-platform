import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { SHARED_OPTIONS } from '@/themes/_core/options';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

/**
 * javanese-batik — "Gebyok & Batik" (docs/19 §5).
 * Pintu gebyok berukir, gunungan wayang, tepi batik parang/kawung.
 * Keluarga `javanese-heritage`: Playfair (judul) + Cormorant (isi) + Great Vibes.
 */

const soga: ThemeTokens = {
  colors: {
    bg: '#f3e6cf',
    surface: '#fbf3e2',
    primary: '#5a3a22',
    accent: '#c9a24b',
    text: '#33220f',
    muted: '#7a6547',
  },
  fonts: {
    display: FONT_STACKS.playfair,
    body: FONT_STACKS.cormorant,
    script: FONT_STACKS.greatVibes,
  },
  radius: '6px',
  motion: { intensity: 'medium', ease: 'cubic-bezier(0.25, 1, 0.5, 1)' },
};

const goldBlack: ThemeTokens = {
  ...soga,
  colors: {
    bg: '#151515',
    surface: '#1f1c16',
    primary: '#d4af37',
    accent: '#e7cf8d',
    text: '#f4ecd8',
    muted: '#b3a480',
  },
};

const indigo: ThemeTokens = {
  ...soga,
  colors: {
    bg: '#f2ecd9',
    surface: '#fbf6ea',
    primary: '#1f2a5c',
    accent: '#b48b3c',
    text: '#1b2138',
    muted: '#626879',
  },
};

export const manifest: ThemeManifest = {
  // Opsi tampilan yang didukung tema ini (Fase 25C, docs/21 §2).
  options: [
    SHARED_OPTIONS.coverOverlay,
    SHARED_OPTIONS.coverOverlayOpacity,
    SHARED_OPTIONS.coverTextColor,
    SHARED_OPTIONS.coverStyle,
    SHARED_OPTIONS.showGuestName,
    SHARED_OPTIONS.imageMode,
  ],

  slug: 'javanese-batik',
  name: 'Javanese Batik',
  description: 'Gebyok berukir, gunungan wayang, dan batik parang-kawung yang bergeser pelan.',
  category: ['adat'],
  tier: 'eksklusif',
  badges: ['baru'],
  palette: [soga.colors.primary, soga.colors.accent, soga.colors.bg],
  supports: [
    'cover',
    'hero',
    'quote',
    'couple',
    'countdown',
    'events',
    'location',
    'story',
    'gallery',
    'rsvp',
    'gift',
    'closing',
  ],
  defaultTokens: soga,
  previewImage: '/themes/javanese-batik/mockups/soga.webp',
  opening: 'door',

  family: 'javanese-heritage',
  colorways: [
    { id: 'soga', name: 'Soga', swatches: ['#5a3a22', '#c9a24b', '#f3e6cf'], tokens: soga },
    {
      id: 'gold-black',
      name: 'Gold Black',
      swatches: ['#d4af37', '#e7cf8d', '#151515'],
      tokens: goldBlack,
    },
    { id: 'indigo', name: 'Indigo', swatches: ['#1f2a5c', '#b48b3c', '#f2ecd9'], tokens: indigo },
  ],
  layouts: {
    hero: ['hero-full', 'hero-framed'],
    couple: ['couple-stacked', 'couple-side'],
    events: ['events-timeline', 'events-cards'],
    gallery: ['gallery-masonry', 'gallery-grid'],
  },
  tags: ['adat', 'jawa', 'batik', 'gunungan', 'emas'],
  releasedAt: '2026-03-07',
  flexible: true,
  eventTypes: ['pernikahan'],
  ornamentKind: 'batik-kawung',
  motionSignature: 'batik-drift',
  mockups: [
    { colorwayId: 'soga', images: ['/themes/javanese-batik/mockups/soga.webp'] },
    { colorwayId: 'gold-black', images: ['/themes/javanese-batik/mockups/gold-black.webp'] },
    { colorwayId: 'indigo', images: ['/themes/javanese-batik/mockups/indigo.webp'] },
  ],
};

import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { SHARED_OPTIONS } from '@/themes/_core/options';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

/**
 * vintage-letter — "Surat Lama" (docs/19 §3).
 * Amplop kertas, segel lilin, cap pos, garis emas ganda, foto sepia bersudut.
 * Keluarga `letter-archive`: display serif Cormorant (huruf kapital berspasi),
 * isi juga Cormorant (surat), sapaan tangan Pinyon Script.
 */

const burgundy: ThemeTokens = {
  colors: {
    bg: '#f5ecd9',
    surface: '#fffaf1',
    primary: '#6b1d2b',
    accent: '#b08d57',
    text: '#3a2a22',
    muted: '#7d6553',
  },
  fonts: {
    display: FONT_STACKS.cormorant,
    body: FONT_STACKS.cormorant,
    script: FONT_STACKS.pinyon,
  },
  radius: '3px',
  motion: { intensity: 'medium', ease: 'cubic-bezier(0.22, 1, 0.36, 1)' },
};

const navyIvory: ThemeTokens = {
  ...burgundy,
  colors: {
    bg: '#f4efe3',
    surface: '#fffdf6',
    primary: '#1f2f4f',
    accent: '#a98a5a',
    text: '#2a2a33',
    muted: '#6f6a5e',
  },
};

const forest: ThemeTokens = {
  ...burgundy,
  colors: {
    bg: '#f1ecde',
    surface: '#fbf9f1',
    primary: '#2f4a3a',
    accent: '#9c8a55',
    text: '#243026',
    muted: '#5a6355',
  },
};

const sepia: ThemeTokens = {
  ...burgundy,
  colors: {
    bg: '#f3e7d1',
    surface: '#fdf7ea',
    primary: '#7a5a3a',
    accent: '#b08d57',
    text: '#3d2f23',
    muted: '#6f5d49',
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

  slug: 'vintage-letter',
  name: 'Vintage Letter',
  description: 'Amplop kertas tua, segel lilin, dan cap pos — surat yang dibuka perlahan.',
  category: ['vintage'],
  tier: 'premium',
  badges: ['baru'],
  palette: [burgundy.colors.primary, burgundy.colors.accent, burgundy.colors.bg],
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
  defaultTokens: burgundy,
  previewImage: '/themes/vintage-letter/mockups/burgundy.webp',
  opening: 'envelope',

  family: 'letter-archive',
  colorways: [
    {
      id: 'burgundy',
      name: 'Burgundy',
      swatches: ['#6b1d2b', '#b08d57', '#f5ecd9'],
      tokens: burgundy,
    },
    {
      id: 'navy-ivory',
      name: 'Navy Ivory',
      swatches: ['#1f2f4f', '#a98a5a', '#f4efe3'],
      tokens: navyIvory,
    },
    { id: 'forest', name: 'Forest', swatches: ['#2f4a3a', '#9c8a55', '#f1ecde'], tokens: forest },
    { id: 'sepia', name: 'Sepia', swatches: ['#7a5a3a', '#b08d57', '#f3e7d1'], tokens: sepia },
  ],
  layouts: {
    hero: ['hero-framed', 'hero-split'],
    couple: ['couple-stacked', 'couple-side'],
    events: ['events-timeline', 'events-cards'],
    gallery: ['gallery-carousel', 'gallery-masonry'],
  },
  tags: ['vintage', 'surat', 'pos', 'klasik', 'emas'],
  releasedAt: '2026-03-05',
  flexible: true,
  eventTypes: ['pernikahan', 'lainnya'],
  ornamentKind: 'letter-stamp',
  motionSignature: 'page-turn',
  mockups: [
    { colorwayId: 'burgundy', images: ['/themes/vintage-letter/mockups/burgundy.webp'] },
    { colorwayId: 'navy-ivory', images: ['/themes/vintage-letter/mockups/navy-ivory.webp'] },
    { colorwayId: 'forest', images: ['/themes/vintage-letter/mockups/forest.webp'] },
    { colorwayId: 'sepia', images: ['/themes/vintage-letter/mockups/sepia.webp'] },
  ],
};

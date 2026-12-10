import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { SHARED_OPTIONS } from '@/themes/_core/options';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

const blushTokens: ThemeTokens = {
  colors: {
    bg: '#fffaf9',
    surface: '#ffffff',
    primary: '#b8385b',
    accent: '#d9a3b0',
    text: '#3a2430',
    muted: '#8a6b75',
  },
  fonts: {
    display: FONT_STACKS.playfair,
    body: FONT_STACKS.inter,
    script: FONT_STACKS.greatVibes,
  },
  radius: '24px',
  motion: { intensity: 'high', ease: 'cubic-bezier(0.22, 1, 0.36, 1)' },
};

const lavenderTokens: ThemeTokens = {
  ...blushTokens,
  colors: {
    bg: '#f8f5fc',
    surface: '#ffffff',
    primary: '#5f4a7d',
    accent: '#b9a6d6',
    text: '#33243f',
    muted: '#6a5c7a',
  },
};

const burgundyTokens: ThemeTokens = {
  ...blushTokens,
  colors: {
    bg: '#fbf1f1',
    surface: '#fffdfd',
    primary: '#7a1f33',
    accent: '#b23a48',
    text: '#34141d',
    muted: '#84606a',
  },
};

const peachTokens: ThemeTokens = {
  ...blushTokens,
  colors: {
    bg: '#fffaf5',
    surface: '#fffefc',
    primary: '#a0542f',
    accent: '#f0bc98',
    text: '#3d2b22',
    muted: '#7d6355',
  },
};

/** Keluarga "Taman Mawar Romantis" (docs/19 §2). */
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

  slug: 'rose-garden',
  name: 'Rose Garden',
  description: 'Pintu taman terbuka, mawar mekar saat scroll, kelopak beterbangan.',
  category: ['floral', 'modern'],
  tier: 'premium',
  badges: ['populer'],
  palette: ['#b8385b', '#d9a3b0', '#fffaf9'],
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
    'dresscode',
    'closing',
  ],
  defaultTokens: blushTokens,
  previewImage: '/themes/rose-garden/mockups/blush.webp',
  opening: 'door',

  family: 'garden-romance',
  colorways: [
    {
      id: 'blush',
      name: 'Blush',
      swatches: ['#b8385b', '#d9a3b0', '#fffaf9'],
      tokens: blushTokens,
    },
    {
      id: 'burgundy',
      name: 'Burgundy',
      swatches: ['#7a1f33', '#b23a48', '#fbf1f1'],
      tokens: burgundyTokens,
    },
    {
      id: 'lavender',
      name: 'Lavender',
      swatches: ['#5f4a7d', '#b9a6d6', '#f8f5fc'],
      tokens: lavenderTokens,
    },
    {
      id: 'peach',
      name: 'Peach',
      swatches: ['#b4653c', '#f0bc98', '#fffaf5'],
      tokens: peachTokens,
    },
  ],
  layouts: {
    hero: ['hero-framed', 'hero-full', 'hero-split'],
    couple: ['couple-stacked', 'couple-side'],
    gallery: ['gallery-carousel', 'gallery-masonry', 'gallery-grid'],
  },
  tags: ['floral', 'romantis', 'mawar', 'taman'],
  releasedAt: '2026-01-20',
  flexible: true,
  eventTypes: ['pernikahan'],
  ornamentKind: 'floral-arch',
  motionSignature: 'petal-drift',
  mockups: [
    { colorwayId: 'blush', images: ['/themes/rose-garden/mockups/blush.webp'] },
    { colorwayId: 'burgundy', images: ['/themes/rose-garden/mockups/burgundy.webp'] },
    { colorwayId: 'peach', images: ['/themes/rose-garden/mockups/peach.webp'] },
  ],
};

import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

/**
 * bali-ornament — "Candi Bentar" (docs/19 §6).
 * Gerbang candi bentar, ukiran karang bentulu, penjor, kelopak kamboja.
 * Keluarga `bali-temple`: Cinzel (judul kapital) + Cormorant (isi).
 */

const goldGreen: ThemeTokens = {
  colors: {
    bg: '#fbf6e6',
    surface: '#fffdf4',
    primary: '#1f3d2b',
    accent: '#c9a24b',
    text: '#23302a',
    muted: '#5f6f61',
  },
  fonts: {
    display: FONT_STACKS.cinzel,
    body: FONT_STACKS.cormorant,
    script: FONT_STACKS.cormorant,
  },
  radius: '8px',
  motion: { intensity: 'high', ease: 'cubic-bezier(0.22, 1, 0.36, 1)' },
};

const sunset: ThemeTokens = {
  ...goldGreen,
  colors: {
    bg: '#fff3df',
    surface: '#fffaf1',
    primary: '#3a1c10',
    accent: '#d9772b',
    text: '#3b2416',
    muted: '#7a5a44',
  },
};

const white: ThemeTokens = {
  ...goldGreen,
  colors: {
    bg: '#ffffff',
    surface: '#fdfbf6',
    primary: '#2d2d2d',
    accent: '#c9a24b',
    text: '#2a2a2a',
    muted: '#5f5f5f',
  },
};

export const manifest: ThemeManifest = {
  slug: 'bali-ornament',
  name: 'Bali Ornament',
  description: 'Gerbang candi bentar, ukiran karang bentulu, dan penjor yang berayun.',
  category: ['adat'],
  tier: 'eksklusif',
  badges: ['baru'],
  palette: [goldGreen.colors.primary, goldGreen.colors.accent, goldGreen.colors.bg],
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
  defaultTokens: goldGreen,
  previewImage: '/themes/bali-ornament/mockups/gold-green.webp',
  opening: 'gate',

  family: 'bali-temple',
  colorways: [
    {
      id: 'gold-green',
      name: 'Gold Green',
      swatches: ['#1f3d2b', '#c9a24b', '#fbf6e6'],
      tokens: goldGreen,
    },
    { id: 'sunset', name: 'Sunset', swatches: ['#d9772b', '#3a1c10', '#fff3df'], tokens: sunset },
    { id: 'white', name: 'White', swatches: ['#c9a24b', '#2d2d2d', '#ffffff'], tokens: white },
  ],
  layouts: {
    hero: ['hero-arch', 'hero-full'],
    couple: ['couple-side', 'couple-stacked'],
    events: ['events-cards', 'events-numbered'],
    gallery: ['gallery-grid', 'gallery-masonry'],
  },
  tags: ['adat', 'bali', 'ukiran', 'penjor', 'emas'],
  releasedAt: '2026-03-08',
  flexible: true,
  eventTypes: ['pernikahan'],
  ornamentKind: 'candi-bentar',
  motionSignature: 'penjor-sway',
  mockups: [
    { colorwayId: 'gold-green', images: ['/themes/bali-ornament/mockups/gold-green.webp'] },
    { colorwayId: 'sunset', images: ['/themes/bali-ornament/mockups/sunset.webp'] },
    { colorwayId: 'white', images: ['/themes/bali-ornament/mockups/white.webp'] },
  ],
};

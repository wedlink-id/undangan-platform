import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

const burgundyTokens: ThemeTokens = {
  colors: {
    bg: '#f6efe4',
    surface: '#fffdf7',
    primary: '#5b1b25',
    accent: '#c9a24b',
    text: '#3b2a22',
    muted: '#7c6353',
  },
  fonts: {
    display: FONT_STACKS.cormorant,
    body: FONT_STACKS.inter,
    script: FONT_STACKS.pinyon,
  },
  radius: '4px',
  motion: { intensity: 'medium', ease: 'cubic-bezier(0.22, 1, 0.36, 1)' },
};

const navyIvoryTokens: ThemeTokens = {
  ...burgundyTokens,
  colors: {
    bg: '#f4efe3',
    surface: '#fffdf6',
    primary: '#1f2f4f',
    accent: '#b08d57',
    text: '#2a2a33',
    muted: '#6d6a5f',
  },
};

const sepiaTokens: ThemeTokens = {
  ...burgundyTokens,
  colors: {
    bg: '#f3e7d1',
    surface: '#fdf7ea',
    primary: '#7a5a3a',
    accent: '#b08d57',
    text: '#3b2a22',
    muted: '#7c6353',
  },
};

/** Keluarga "Surat Lama" (docs/19 §3) — amplop, segel lilin, kertas. */
export const manifest: ThemeManifest = {
  slug: 'burgundy-vintage',
  name: 'Burgundy Vintage',
  description: 'Amplop marun, segel lilin emas, surat tua dan foto bernuansa sepia.',
  category: ['vintage', 'luxury'],
  tier: 'luxury',
  badges: ['baru'],
  palette: ['#5b1b25', '#c9a24b', '#f6efe4'],
  supports: [
    'cover',
    'hero',
    'quote',
    'couple',
    'countdown',
    'events',
    'location',
    'gallery',
    'closing',
  ],
  defaultTokens: burgundyTokens,
  previewImage: '/themes/burgundy-vintage/mockups/burgundy.webp',
  opening: 'envelope',

  family: 'vintage-paper',
  colorways: [
    {
      id: 'burgundy',
      name: 'Burgundy',
      swatches: ['#5b1b25', '#c9a24b', '#f6efe4'],
      tokens: burgundyTokens,
    },
    {
      id: 'navy-ivory',
      name: 'Navy Ivory',
      swatches: ['#1f2f4f', '#b08d57', '#f4efe3'],
      tokens: navyIvoryTokens,
    },
    {
      id: 'sepia',
      name: 'Sepia',
      swatches: ['#7a5a3a', '#b08d57', '#f3e7d1'],
      tokens: sepiaTokens,
    },
  ],
  layouts: {
    hero: ['hero-full', 'hero-framed', 'hero-split'],
    couple: ['couple-stacked', 'couple-side'],
    gallery: ['gallery-masonry', 'gallery-grid', 'gallery-carousel'],
  },
  tags: ['vintage', 'surat', 'emas', 'klasik'],
  releasedAt: '2026-02-10',
  flexible: true,
  eventTypes: ['pernikahan'],
  ornamentKind: 'paper-envelope',
  motionSignature: 'dust-gold',
  mockups: [
    { colorwayId: 'burgundy', images: ['/themes/burgundy-vintage/mockups/burgundy.webp'] },
    { colorwayId: 'navy-ivory', images: ['/themes/burgundy-vintage/mockups/navy-ivory.webp'] },
    { colorwayId: 'sepia', images: ['/themes/burgundy-vintage/mockups/sepia.webp'] },
  ],
};

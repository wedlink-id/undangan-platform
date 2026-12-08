import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

/**
 * islami-geometric — "Arabesque" (docs/19 §4).
 * Gerbang lengkung ogee, pola bintang delapan segi, ayat Arab RTL.
 * Keluarga `geometric-sacred`: Cinzel (judul kapital) + Amiri (isi & ayat).
 */

const emeraldGold: ThemeTokens = {
  colors: {
    bg: '#f7f3e8',
    surface: '#fffdf6',
    primary: '#0f5132',
    accent: '#c9a24b',
    text: '#1e2b23',
    muted: '#5c6b60',
  },
  fonts: {
    display: FONT_STACKS.cinzel,
    body: FONT_STACKS.amiri,
    script: FONT_STACKS.cormorant,
  },
  radius: '10px',
  motion: { intensity: 'medium', ease: 'cubic-bezier(0.33, 1, 0.68, 1)' },
};

const navyGold: ThemeTokens = {
  ...emeraldGold,
  colors: {
    bg: '#fbf8ef',
    surface: '#fffdf8',
    primary: '#14213d',
    accent: '#c9a24b',
    text: '#1d2436',
    muted: '#6c7284',
  },
};

const cream: ThemeTokens = {
  ...emeraldGold,
  colors: {
    bg: '#f5efe0',
    surface: '#fffcf2',
    primary: '#2a3b2f',
    accent: '#b9913f',
    text: '#26302a',
    muted: '#5f6659',
  },
};

const blackGold: ThemeTokens = {
  ...emeraldGold,
  colors: {
    bg: '#121212',
    surface: '#1c1a16',
    primary: '#c9a24b',
    accent: '#e6cf8b',
    text: '#f6f0dc',
    muted: '#b3a88c',
  },
};

export const manifest: ThemeManifest = {
  slug: 'islami-geometric',
  name: 'Islami Geometric',
  description: 'Gerbang arabesque, pola bintang delapan segi, dan ayat Arab yang lapang.',
  category: ['islami'],
  tier: 'premium',
  badges: ['baru'],
  palette: [emeraldGold.colors.primary, emeraldGold.colors.accent, emeraldGold.colors.bg],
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
  defaultTokens: emeraldGold,
  previewImage: '/themes/islami-geometric/mockups/emerald-gold.webp',
  opening: 'door',

  family: 'geometric-sacred',
  colorways: [
    {
      id: 'emerald-gold',
      name: 'Emerald Gold',
      swatches: ['#0f5132', '#c9a24b', '#f7f3e8'],
      tokens: emeraldGold,
    },
    {
      id: 'navy-gold',
      name: 'Navy Gold',
      swatches: ['#14213d', '#c9a24b', '#fbf8ef'],
      tokens: navyGold,
    },
    { id: 'cream', name: 'Cream', swatches: ['#2a3b2f', '#b9913f', '#f5efe0'], tokens: cream },
    {
      id: 'black-gold',
      name: 'Black Gold',
      swatches: ['#c9a24b', '#f6f0dc', '#121212'],
      tokens: blackGold,
    },
  ],
  layouts: {
    hero: ['hero-framed', 'hero-full'],
    couple: ['couple-side', 'couple-stacked'],
    events: ['events-cards', 'events-timeline'],
    gallery: ['gallery-grid', 'gallery-masonry'],
  },
  tags: ['islami', 'geometris', 'emas', 'ayat', 'tenang'],
  releasedAt: '2026-03-06',
  flexible: true,
  eventTypes: ['pernikahan', 'khitan', 'aqiqah'],
  ornamentKind: 'mihrab-arch',
  motionSignature: 'geometric-rotate',
  mockups: [
    { colorwayId: 'emerald-gold', images: ['/themes/islami-geometric/mockups/emerald-gold.webp'] },
    { colorwayId: 'navy-gold', images: ['/themes/islami-geometric/mockups/navy-gold.webp'] },
    { colorwayId: 'cream', images: ['/themes/islami-geometric/mockups/cream.webp'] },
    { colorwayId: 'black-gold', images: ['/themes/islami-geometric/mockups/black-gold.webp'] },
  ],
};

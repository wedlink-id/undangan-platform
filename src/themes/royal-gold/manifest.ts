import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

/**
 * royal-gold — "Tirai Beludru" (docs/19 §7).
 * Tirai dua panel, lampu sorot, monogram emas, kilau menyapu judul.
 * Keluarga `royal-stage`: Cinzel (judul) + Playfair (isi) + Pinyon (tanda tangan).
 */

const goldBlack: ThemeTokens = {
  colors: {
    bg: '#0e0e0e',
    surface: '#171614',
    primary: '#d4af37',
    accent: '#f0dfa3',
    text: '#f7f2e3',
    muted: '#b8ac8d',
  },
  fonts: {
    display: FONT_STACKS.cinzel,
    body: FONT_STACKS.playfair,
    script: FONT_STACKS.pinyon,
  },
  radius: '4px',
  motion: { intensity: 'high', ease: 'cubic-bezier(0.33, 1, 0.68, 1)' },
};

const ivoryGold: ThemeTokens = {
  ...goldBlack,
  colors: {
    bg: '#fbf7ec',
    surface: '#fffdf6',
    primary: '#7d5f16',
    accent: '#5f4a10',
    text: '#2f2a20',
    muted: '#6f6552',
  },
};

const burgundyGold: ThemeTokens = {
  ...goldBlack,
  colors: {
    bg: '#5b1424',
    surface: '#6b1a2c',
    primary: '#d4af37',
    accent: '#f2e2b0',
    text: '#fdf6ec',
    muted: '#dcc4bb',
  },
};

export const manifest: ThemeManifest = {
  slug: 'royal-gold',
  name: 'Royal Gold',
  description: 'Tirai beludru menyibak, lampu sorot, dan kilau emas yang menyapu nama.',
  category: ['luxury'],
  tier: 'luxury',
  badges: ['baru'],
  palette: [goldBlack.colors.primary, goldBlack.colors.bg],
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
  defaultTokens: goldBlack,
  previewImage: '/themes/royal-gold/mockups/gold-black.webp',
  opening: 'curtain',

  family: 'royal-stage',
  colorways: [
    {
      id: 'gold-black',
      name: 'Gold Black',
      swatches: ['#d4af37', '#0e0e0e', '#f7f2e3'],
      tokens: goldBlack,
    },
    {
      id: 'ivory-gold',
      name: 'Ivory Gold',
      swatches: ['#b8902f', '#fbf7ec', '#2f2a20'],
      tokens: ivoryGold,
    },
    {
      id: 'burgundy-gold',
      name: 'Burgundy Gold',
      swatches: ['#d4af37', '#5b1424', '#fdf6ec'],
      tokens: burgundyGold,
    },
  ],
  layouts: {
    hero: ['hero-framed', 'hero-arch'],
    couple: ['couple-stacked', 'couple-side'],
    events: ['events-timeline', 'events-cards'],
    gallery: ['gallery-carousel', 'gallery-filmstrip'],
  },
  tags: ['luxury', 'emas', 'tirai', 'elegan', 'panggung'],
  releasedAt: '2026-03-09',
  flexible: true,
  eventTypes: ['pernikahan', 'lainnya'],
  ornamentKind: 'velvet-curtain',
  motionSignature: 'gold-sweep',
  mockups: [
    { colorwayId: 'gold-black', images: ['/themes/royal-gold/mockups/gold-black.webp'] },
    { colorwayId: 'ivory-gold', images: ['/themes/royal-gold/mockups/ivory-gold.webp'] },
    { colorwayId: 'burgundy-gold', images: ['/themes/royal-gold/mockups/burgundy-gold.webp'] },
  ],
};

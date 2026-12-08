import type { ThemeManifest, ThemeTokens } from '@/themes/_core/contract';
import { FONT_STACKS } from '@/themes/_core/font-stacks';

/**
 * starry-night — keluarga celestial-night (docs/19).
 * Langit bintang, bulan sabit, nama berkilau tipis.
 */

const navyTokens: ThemeTokens = {
  colors: {
    bg: '#0b1230',
    surface: '#141b3f',
    primary: '#f2e9c9',
    accent: '#e8d9a0',
    text: '#f4f0e4',
    muted: '#bab6a5',
  },
  fonts: {
    display: FONT_STACKS.cormorant,
    body: FONT_STACKS.cormorant,
    script: FONT_STACKS.greatVibes,
  },
  radius: '10px',
  motion: { intensity: 'high', ease: 'cubic-bezier(0.33, 1, 0.68, 1)' },
};

const purpleTokens: ThemeTokens = {
  ...navyTokens,
  colors: {
    bg: '#1b1038',
    surface: '#251748',
    primary: '#efe6ff',
    accent: '#c9b6ff',
    text: '#f2ecff',
    muted: '#b5a9d2',
  },
};

export const manifest: ThemeManifest = {
  slug: 'starry-night',
  name: 'Starry Night',
  description: 'Langit bintang, bulan sabit, nama berkilau tipis.',
  category: ['luxury', 'modern'],
  tier: 'premium',
  badges: ['baru'],
  palette: ['#f2e9c9', '#e8d9a0', '#0b1230'],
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
  defaultTokens: navyTokens,
  previewImage: '/themes/starry-night/mockups/navy.webp',
  opening: 'fade',

  family: 'celestial-night',
  colorways: [
    { id: 'navy', name: 'Navy', swatches: ['#f2e9c9', '#0b1230', '#e8d9a0'], tokens: navyTokens },
    {
      id: 'purple',
      name: 'Purple',
      swatches: ['#efe6ff', '#1b1038', '#c9b6ff'],
      tokens: purpleTokens,
    },
  ],
  layouts: {
    hero: ['hero-arch', 'hero-full'],
    couple: ['couple-carousel', 'couple-stacked'],
    events: ['events-numbered', 'events-cards'],
    gallery: ['gallery-masonry', 'gallery-carousel'],
  },
  tags: ['bintang', 'malam', 'gelap', 'megah', 'glow'],
  releasedAt: '2026-03-12',
  flexible: true,
  eventTypes: ['pernikahan', 'lainnya'],
  ornamentKind: 'moon-stars',
  motionSignature: 'star-twinkle',
  mockups: [
    { colorwayId: 'navy', images: ['/themes/starry-night/mockups/navy.webp'] },
    { colorwayId: 'purple', images: ['/themes/starry-night/mockups/purple.webp'] },
  ],
};
